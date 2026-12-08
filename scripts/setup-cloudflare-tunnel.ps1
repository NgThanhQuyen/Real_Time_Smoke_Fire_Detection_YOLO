param(
    [string]$Hostname = "flareai.live",
    [string]$TunnelName = "flareai",
    [switch]$IncludeWww,
    [switch]$NoStart
)

$ErrorActionPreference = "Stop"

$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$CloudflaredDir = Join-Path $RepoRoot "runtime\cloudflared"
$EnvFile = Join-Path $RepoRoot ".env"
$EnvExampleFile = Join-Path $RepoRoot ".env.example"
$DockerVolume = "${CloudflaredDir}:/home/nonroot/.cloudflared"

New-Item -ItemType Directory -Force -Path $CloudflaredDir | Out-Null

Write-Host "==> 1. Kiem tra Docker..." -ForegroundColor Cyan
docker info | Out-Null
if ($LASTEXITCODE -ne 0) {
    throw "Docker Desktop chua chay. Hay mo Docker Desktop roi chay lai script nay."
}

$CertFile = Join-Path $CloudflaredDir "cert.pem"
if (-not (Test-Path $CertFile)) {
    Write-Host "==> 2. Dang nhap Cloudflare de cap cert.pem cho '$Hostname'..." -ForegroundColor Cyan
    Write-Host "    Mo duong link hien ra tren trinh duyet va bam Authorize cho domain '$Hostname'." -ForegroundColor Yellow
    docker run --rm -it -v $DockerVolume cloudflare/cloudflared:latest tunnel login
    if ($LASTEXITCODE -ne 0 -or -not (Test-Path $CertFile)) {
        throw "Chua tao duoc $CertFile. Hay kiem tra lai buoc Authorize tren trinh duyet."
    }
} else {
    Write-Host "==> 2. Da co cert.pem tai runtime/cloudflared/cert.pem" -ForegroundColor Green
}

$CredFile = Get-ChildItem -Path $CloudflaredDir -Filter "*.json" -File | Select-Object -First 1
if (-not $CredFile) {
    Write-Host "==> 3. Tao Named Tunnel '$TunnelName'..." -ForegroundColor Cyan
    docker run --rm -v $DockerVolume cloudflare/cloudflared:latest `
        tunnel --origincert /home/nonroot/.cloudflared/cert.pem create $TunnelName
    if ($LASTEXITCODE -ne 0) {
        throw "Khong tao duoc tunnel '$TunnelName'. Neu ten da ton tai, thu chay lai voi: -TunnelName flareai-2"
    }
    $CredFile = Get-ChildItem -Path $CloudflaredDir -Filter "*.json" -File | Select-Object -First 1
}

if (-not $CredFile) {
    throw "Khong tim thay file credentials <UUID>.json trong $CloudflaredDir"
}

$TunnelId = $CredFile.BaseName
Write-Host "==> 3. Su dung Tunnel ID: $TunnelId" -ForegroundColor Green

Write-Host "==> 4. Gan DNS '$Hostname' vao tunnel '$TunnelName'..." -ForegroundColor Cyan
docker run --rm -v $DockerVolume cloudflare/cloudflared:latest `
    tunnel --origincert /home/nonroot/.cloudflared/cert.pem route dns --overwrite-dns $TunnelName $Hostname
if ($LASTEXITCODE -ne 0) {
    throw "Gan DNS that bai. Hay kiem tra '$Hostname' da o trang thai Active tren Cloudflare chua."
}

$IngressLines = @(
    "  - hostname: $Hostname",
    "    service: http://frontend:80"
)

if ($IncludeWww) {
    $WwwHost = "www.$Hostname"
    docker run --rm -v $DockerVolume cloudflare/cloudflared:latest `
        tunnel --origincert /home/nonroot/.cloudflared/cert.pem route dns --overwrite-dns $TunnelName $WwwHost
    $IngressLines += @(
        "  - hostname: $WwwHost",
        "    service: http://frontend:80"
    )
}

$ConfigYaml = @(
    "tunnel: $TunnelId",
    "credentials-file: /home/nonroot/.cloudflared/$TunnelId.json",
    "",
    "ingress:"
) + $IngressLines + @(
    "  - service: http_status:404"
)

$ConfigPath = Join-Path $CloudflaredDir "config.yml"
$Utf8NoBom = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllText($ConfigPath, ($ConfigYaml -join "`n") + "`n", $Utf8NoBom)
Write-Host "==> 5. Da ghi cau hinh tunnel tai runtime/cloudflared/config.yml" -ForegroundColor Green

if (-not (Test-Path $EnvFile)) {
    Copy-Item $EnvExampleFile $EnvFile
    Write-Host "==> 6. Da tao .env tu .env.example" -ForegroundColor Yellow
}

$EnvLines = [System.Collections.Generic.List[string]]::new()
if (Test-Path $EnvFile) {
    foreach ($line in [System.IO.File]::ReadAllLines($EnvFile)) {
        $EnvLines.Add($line)
    }
}

$TargetHttpsOrigin = "https://$Hostname"
$HasAppOrigin = $false
$HasPublicOrigin = $false

for ($i = 0; $i -lt $EnvLines.Count; $i++) {
    $line = $EnvLines[$i]
    if ($line -match '^\s*APP_ORIGIN\s*=(.*)$') {
        $HasAppOrigin = $true
        $existing = ($Matches[1] -split ',') | ForEach-Object { $_.Trim() } | Where-Object { $_ -ne '' }
        $merged = [System.Collections.Generic.List[string]]::new()
        foreach ($item in $existing) { $merged.Add($item) }
        if (-not ($merged -contains $TargetHttpsOrigin)) { $merged.Add($TargetHttpsOrigin) }
        if ($IncludeWww -and -not ($merged -contains "https://www.$Hostname")) { $merged.Add("https://www.$Hostname") }
        $EnvLines[$i] = "APP_ORIGIN=" + ($merged -join ",")
    }
    elseif ($line -match '^\s*PUBLIC_API_ORIGIN\s*=') {
        $HasPublicOrigin = $true
        $EnvLines[$i] = "PUBLIC_API_ORIGIN=$TargetHttpsOrigin"
    }
}

if (-not $HasAppOrigin) {
    $EnvLines.Add("APP_ORIGIN=http://localhost,http://localhost:80,http://127.0.0.1,http://127.0.0.1:80,$TargetHttpsOrigin")
}
if (-not $HasPublicOrigin) {
    $EnvLines.Add("PUBLIC_API_ORIGIN=$TargetHttpsOrigin")
}

[System.IO.File]::WriteAllLines($EnvFile, $EnvLines, $Utf8NoBom)
Write-Host "==> 6. Da cap nhat APP_ORIGIN va PUBLIC_API_ORIGIN=$TargetHttpsOrigin trong .env" -ForegroundColor Green

if (-not $NoStart) {
    Write-Host "==> 7. Khoi dong toan bo FLARE + Chatbot + Cloudflare Tunnel..." -ForegroundColor Cyan
    Push-Location $RepoRoot
    try {
        docker compose up -d --build
    }
    finally {
        Pop-Location
    }
    Write-Host ""
    Write-Host "Hoan tat! Web va Chatbot dang chay tai: $TargetHttpsOrigin" -ForegroundColor Green
    Write-Host "Lan sau chi can chay: docker compose up -d (hoac docker compose up -d --build khi sua code)" -ForegroundColor Cyan
}

