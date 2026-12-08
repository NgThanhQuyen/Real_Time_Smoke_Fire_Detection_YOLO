# FLARE — Fire Location And Recognition Engine

<div align="center">

**Hệ thống Giám sát, Phát hiện Hỏa hoạn (Lửa & Khói) Thời Gian Thực, Quản lý Vòng đời MLOps & Trợ lý An toàn PCCC Thông minh**

[![Python Version](https://img.shields.io/badge/Python-3.11%2B-blue.svg?logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/Backend-FastAPI%200.111-009688.svg?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/Frontend-React%2019%20%2B%20TypeScript-61DAFB.svg?logo=react&logoColor=black)](https://react.dev/)
[![Ultralytics YOLO11](https://img.shields.io/badge/AI%20Model-YOLO11n-00599C.svg?logo=ultralytics&logoColor=white)](https://docs.ultralytics.com/)
[![MLflow](https://img.shields.io/badge/MLOps-DagsHub%20MLflow-0194E2.svg?logo=mlflow&logoColor=white)](https://dagshub.com/)
[![Kaggle](https://img.shields.io/badge/Compute-Kaggle%20GPU%20API-20BEFF.svg?logo=kaggle&logoColor=white)](https://www.kaggle.com/)
[![Local RAG](https://img.shields.io/badge/AI%20Assistant-Local%20RAG-FF6F00.svg?logo=huggingface&logoColor=white)](#-14-trợ-lý-thông-minh-flare-ai-actionable-local-rag-co-pilot)
[![Security](https://img.shields.io/badge/Security-Argon2id%20%7C%20Fernet%20%7C%20RBAC-red.svg)](https://cryptography.io/)
[![Status](https://img.shields.io/badge/Status-Production%20Ready-success.svg)](#)

<br/><br/>

<img src="assets/demo/homepage.png" alt="FLARE System Homepage" width="100%" />

</div>

---

## 🎬 Demo Dự Đoán & Vận Hành Thực Tế

### Video mô hình YOLO11n dự đoán thực tế
<div align="center">
  <video src="assets/demo/video_du_doan.mp4" controls muted playsinline width="100%"></video>
  <p><em>Nếu trình duyệt hoặc GitHub preview không tự phát video, nhấn trực tiếp vào liên kết: <a href="assets/demo/video_du_doan.mp4">▶️ Xem / Tải Video Demo Mô Hình Dự Đoán (MP4 · 3.9 MB)</a></em></p>
</div>

### Ảnh chụp triển khai thực tế (`https://flareai.live`)
| Giám sát IP Camera & Trợ lý Flare AI | Giao diện Di động Thời gian thực | Cảnh báo tức thời qua Zalo Bot |
|:---:|:---:|:---:|
| <img src="assets/demo/demo_camera_chatbot.jpg" alt="IP Camera và Flare AI Chatbot" width="320" /> | <img src="assets/demo/demo_mobile_realtime.jpg" alt="Giám sát di động qua flareai.live" width="210" /> | <img src="assets/demo/demo_zalo_alert.jpg" alt="Cảnh báo Zalo Bot LỬA và KHÓI" width="210" /> |
| *Camera phòng bếp phát hiện `Lửa 48%` kết hợp Chatbot hướng dẫn cấu hình* | *Chạy live tại `flareai.live` trên điện thoại (`136 ms`, `2.0 FPS`, `Lửa 70%`)* | *Thông báo Zalo Bot kèm ảnh minh chứng (`LỬA 68%`, `KHÓI 77%`, nhắc lại `10s`)* |

---

## 📖 1. Giới thiệu tổng quan

**FLARE (Fire Location And Recognition Engine)** là hệ thống cảnh báo hỏa hoạn thời gian thực kết hợp quản lý toàn diện vòng đời mô hình học máy (MLOps), được nghiên cứu và phát triển phục vụ đồ án Khóa luận tốt nghiệp. 

Hệ thống kết hợp mạng nơ-ron tích chập phát hiện vật thể tiên tiến **YOLO11** (Ultralytics) cùng kiến trúc fullstack hiện đại **FastAPI + React 19 + TypeScript**, mang lại giải pháp cảnh báo cháy nổ tự động với độ trễ cực thấp, khả năng tự học cải thiện liên tục (Continual Learning) và trợ lý ảo hỏi đáp PCCC tích hợp.

### Điểm nổi bật của hệ thống:
- ⚡ **Webcam Trực tiếp (Realtime Stream):** Truyền và suy luận luồng webcam laptop trực tiếp qua giao thức WebSocket hai chiều, hiển thị song song camera gốc (43–58 FPS) và luồng có bounding box với độ trễ đầu-cuối trên CPU khoảng `136–218 ms`.
- 📹 **Camera Giám sát IP & Biến Điện thoại thành Camera (CCTV & Phone-as-Camera):** Hỗ trợ kết nối không giới hạn các Camera IP/CCTV chuyên dụng (Ezviz, Imou, Hikvision, Dahua...) và biến smartphone Android/iOS thành camera an ninh AI qua mạng Wi-Fi nội bộ. Hệ thống quét song song, cảnh báo đích danh từng khu vực (Phòng khách, Hầm giữ xe...), bảng thông số OSD Telemetry HUD, chế độ Toàn màn hình và ẩn IP bảo mật (👁️).
- 🎞️ **Phân tích Video Tải lên (Async Video Processing):** Cho phép tải lên video MP4 (tối đa 4K 60FPS) để xử lý ngầm, trích xuất khung hình có box, phân đoạn sự kiện và tua video thông minh.
- 📲 **Cảnh báo tức thời qua Zalo Bot:** Tự động gửi thông báo kèm ảnh minh chứng và vị trí hỏa hoạn tới Zalo của người dùng khi sự kiện cháy/khói được xác nhận bởi thuật toán theo dõi đa khung (`RealtimeEventTracker`).
- 🤖 **Trợ lý AI Co-pilot & Vận hành (Flare AI Assistant):** Nhúng Chat Widget RAG thông minh với chú mascot ngọn lửa chuyển động có thể kéo thả tự do, **tính năng Ra lệnh bằng giọng nói (Voice-to-Action)** tiếng Việt, **hiệu ứng gõ chữ Streaming Text mượt mà**, khả năng **tự động điều khiển giao diện web** (tự chuyển tab, tự bật form thêm camera điền sẵn IP/vị trí, tự kích hoạt webcam) và phân quyền tri thức đa vai trò.
- 🔄 **Chu trình MLOps Khép kín (Human-in-the-Loop Active Learning):** Tiếp nhận phản hồi báo sai từ người dùng, công cụ Canvas SVG vẽ lại bounding box, tự động đóng gói dữ liệu và gọi Kaggle GPU API huấn luyện bù, đồng bộ metrics và checkpoint lên DagsHub MLflow.
- 🧪 **Bộ kiểm định đối soát Golden Test Set (3.857 ảnh):** Tự động đánh giá mô hình mới trên tập kiểm định thực tế khắt khe, đưa ra phán quyết tự động (*Improved* vs *Regressed*), hỗ trợ Kích hoạt thay thế tức thời (Zero Downtime) và Rollback 1-click.

---

## 🏛️ 2. Kiến trúc hệ thống (System Architecture)

```mermaid
flowchart TD
    subgraph Edge["🌐 Cloudflare & Reverse Proxy (https://flareai.live)"]
        CF["Cloudflare Named Tunnel (cloudflared)"]
        Nginx["Nginx Reverse Proxy (:80)"]
    end

    subgraph Client["🖥️ Frontend (React 19 + TypeScript + Vite)"]
        UI_User["Giao diện Người dùng (Webcam / Upload Video)"]
        UI_Camera["Quản lý Camera IP đa khu vực (CCTV & Phone-as-Camera)"]
        UI_Ops["Dashboard Vận hành (Admin Ops)"]
        UI_Model["Canvas SVG Editor & MLOps Center (Admin Model)"]
        Widget["Flare AI Chat Widget (Embeddable, Draggable Mascot)"]
    end

    subgraph Server["⚙️ Backend Core (FastAPI + WebSocket)"]
        Router["API Router (Auth / Videos / Cameras / Realtime / Admin)"]
        Coord["Inference Coordinator (Concurrency Throttling)"]
        CamScanner["Dịch vụ Quét luồng Camera IP (HTTP Snapshot / MJPEG)"]
        Tracker["Bộ lọc sự kiện đa khung (RealtimeEventTracker)"]
        ZaloService["Dịch vụ Zalo Bot API (Fernet Encrypted)"]
        BenchService["Dịch vụ Kiểm định Golden Test (3.857 ảnh)"]
        RetrainService["Dịch vụ Đóng gói & Kích hoạt Kaggle API"]
    end

    subgraph MLOps["🚀 MLOps & AI Cloud Engine"]
        YOLO["YOLO11n Local Inference Engine (PyTorch)"]
        Kaggle["Kaggle GPU Cloud (Auto-Retrain Worker)"]
        MLflow["DagsHub MLflow (Model & Metrics Registry)"]
    end

    subgraph RAG_Service["🤖 RAG Backend Engine (Container chatbot :8001)"]
        RAG_API["FastAPI Semantic Search (/api/chat)"]
        VectorDB["NumPy Cosine Similarity (Multilingual E5)"]
        Gemini["Google Gemini LLM"]
    end

    subgraph Storage["💾 Lưu trữ & CSDL"]
        DB[("SQLite Database (app.sqlite3)")]
        Media[("Kho Media & Bằng chứng (runtime/)")]
        ModelRepo[("Kho mô hình (models/ & runtime/models/)")]
    end

    CF -->|HTTP :80| Nginx
    Nginx -->|/api/* & /api/realtime| Router
    Nginx -->|/chatbot-api/*| RAG_API

    UI_User <-->|WebSocket Stream / REST| Router
    UI_Camera <-->|REST API & SSE / Image Polling| Router
    UI_Ops <-->|REST API| Router
    UI_Model <-->|REST API| Router
    Widget <-->|HTTPS /chatbot-api/chat| Nginx

    Router --> Coord --> YOLO
    Router --> CamScanner --> YOLO
    Router --> Tracker --> ZaloService
    Router --> BenchService
    Router --> RetrainService

    RetrainService -->|kernels_push| Kaggle
    Kaggle -->|Log Metrics & Artifacts| MLflow
    Router -->|Import Model| MLflow

    RAG_API --> VectorDB
    RAG_API --> Gemini

    Router --> DB
    Router --> Media
    YOLO --> ModelRepo
```

---

## 📊 3. Thống kê Tập Dữ liệu & Chỉ số Mô hình Chính thức (Dataset & Model Benchmarks)

### 3.1. Thống kê tập dữ liệu Final (Final SFD Dataset Statistics)
Tập dữ liệu được tổng hợp, làm sạch và chuẩn hóa nhãn nghiêm ngặt gồm **19.492 ảnh** chất lượng cao từ đa dạng bối cảnh thực tế (cháy nhà dân, chung cư cao tầng, kho xưởng, rừng, khói xe, sương mù, ánh đèn vàng...). Điểm nổi bật là tập dữ liệu có tỷ lệ **~20% ảnh âm tính cứng (Hard Negative Backgrounds)** như mây trời, sương sớm, bóng nắng, ánh đèn giao thông... nhằm triệt tiêu tối đa hiện tượng báo động giả trong môi trường thực tế phức tạp.

| Phân vùng (Split) | Tổng số ảnh | Có Lửa (`fire`) | Có Khói (`smoke`) | Cả Lửa & Khói | Ảnh nền âm tính (Background) | Hộp nhãn Lửa (Boxes) | Hộp nhãn Khói (Boxes) |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| **Huấn luyện (Train)** | **13.293** | 6.181 | 8.381 | 3.927 | 2.658 *(20.0%)* | 13.706 | 10.024 |
| **Xác thực (Validation)** | **2.342** | 1.089 | 1.477 | 692 | 468 *(20.0%)* | 2.392 | 1.736 |
| **Kiểm định (Golden Test)**| **3.857** | 1.758 | 2.438 | 1.111 | 772 *(20.0%)* | 3.897 | 2.871 |
| **TỔNG CỘNG** | **19.492** | **9.028** | **12.296** | **5.730** | **3.898** *(20.0%)* | **19.995** | **14.631** |

> **Ghi chú:** Tổng số hộp phát hiện (Bounding Boxes) được gán nhãn chuẩn xác trên toàn bộ dữ liệu là **34.626 boxes** (19.995 box lửa + 14.631 box khói).

---

### 3.2. Chỉ số Đánh giá Mô hình Chính thức (Official YOLO11n SFD Performance)
Mô hình suy luận chính thức được đóng gói sẵn trong hệ thống là **YOLO11n Final SFD** (kích thước siêu nhẹ **5.5 MB**, **2.59M tham số**), được tối ưu hóa cho bài toán giám sát liên tục với độ trễ suy luận thấp nhất.

#### Bảng kết quả đánh giá chi tiết:
| Tập dữ liệu | Phân loại (Class) | Precision (%) | Recall (%) | $mAP_{50}$ (%) | $mAP_{50-95}$ (%) |
|---|---|:---:|:---:|:---:|:---:|
| **Validation Set**<br/>*(2.342 ảnh)* | **Khói (`smoke` - Class 0)** | 83.36% | 80.82% | **84.29%** | 52.29% |
| | **Lửa (`fire` - Class 1)** | 74.09% | 67.60% | **73.03%** | 38.50% |
| | **Toàn thể (Overall)** | **78.72%** | **74.21%** | **78.66%** | **45.39%** |
| **Golden Test Set**<br/>*(3.857 ảnh độc lập)* | **Khói (`smoke` - Class 0)** | 83.49% | 81.71% | **85.88%** | 53.50% |
| | **Lửa (`fire` - Class 1)** | 74.70% | 67.14% | **73.59%** | 38.39% |
| | **Toàn thể (Overall)** | **79.10%** | **74.43%** | **79.73%** | **45.95%** |

#### Thông số kỹ thuật mô hình:
- **Tên mô hình:** `final_sfd_yolo11n` (Ultralytics YOLO11n Object Detection)
- **Kích thước file trọng số:** `5.5 MB` (`best.pt`) — Tích hợp sẵn trong repository
- **Số lượng tham số (Parameters):** `2.59 triệu`
- **Khối lượng tính toán (FLOPs):** `6.5 GFLOPs` (tại `imgsz=640`)
- **Tốc độ suy luận (Inference Latency, `batch=1`, `imgsz=640`):** 
  - GPU NVIDIA Tesla T4 (Kaggle): **~14.76 ms/ảnh** (~67.75 FPS)
  - CPU x86_64 / Intel Core i5-11300H (local): **~57.84–79.58 ms/ảnh** (~12.6–17.3 FPS)
- **Độ trễ đầu-cuối qua WebSocket trên CPU (`2.0 FPS`):** **~136–218 ms** (giữ khung hình hiển thị 43–58 FPS)

---

### 3.3. Cơ chế Lấy mẫu Khung hình (Sampling FPS) & Thuật toán Kích hoạt Cảnh báo

Hệ thống thiết lập cơ chế điều tiết khung hình chuyên biệt cho từng chế độ đầu vào để cân bằng giữa độ nhạy phát hiện, tính tức thời và tải tính toán:

| Chế độ hoạt động | Tốc độ hiển thị gốc (Display FPS) | Tốc độ AI phân tích (Inference FPS) | Tỷ lệ lấy mẫu (với nguồn 30 FPS) | Điều kiện kích hoạt Cảnh báo |
|---|:---:|:---:|:---:|---|
| **Video tải lên** *(Offline)* | 24 - 60 FPS | **100% toàn bộ khung hình** | Lấy 30 khung, bỏ 0 khung | Cửa sổ trượt 1.5s (cần $\ge 60\%$ số frame có lửa/khói kéo dài $\ge 0.7\text{s}$) |
| **Webcam trực tiếp** *(WebSocket)* | **30.0 FPS** (mượt mà) | **2.0 FPS** (1 frame mỗi 500ms) | Lấy 2 khung, bỏ 28 khung | **2 khung hình liên tiếp** ($\ge 0.5\text{s}$) phát hiện ngọn lửa/khói |
| **Camera IP / CCTV** *(Network)* | 15 - 25 FPS (MJPEG) | **~1.5 FPS** (1 frame mỗi 650ms) | Lấy 1.5 khung, bỏ ~28.5 khung | **2 lần quét liên tiếp** ($\ge 0.65\text{s}$) phát hiện ngọn lửa/khói |

- **Cơ chế chống báo động giả:** Nếu ngọn lửa chỉ lóe lên ở 1 khung hình (do ánh đèn phản chiếu hay tàn thuốc lướt qua) rồi biến mất ở khung tiếp theo, bộ lọc `RealtimeEventTracker` sẽ **tự động reset về 0 ngay lập tức**, hoàn toàn không gửi thông báo sai.
- **Cơ chế chống spam thông báo Zalo:** Khi đám cháy diễn ra kéo dài, hệ thống áp dụng cơ chế nhắc nhở định kỳ (`REMINDER_INTERVAL_SECONDS = 10s`) — cứ mỗi 10 giây mới gửi 1 tin nhắc nhở kèm ảnh mới nhất. Sau khi ngọn lửa tắt hoàn toàn quá 5 giây (`EVENT_GAP_SECONDS = 5s`), phiên cảnh báo mới được đóng lại.

---

## 🛠️ 4. Công nghệ sử dụng (Tech Stack)

| Phân hệ | Công nghệ / Thư viện | Vai trò trong hệ thống |
|---|---|---|
| **AI / Computer Vision** | `Ultralytics YOLO11n`, `PyTorch 2.11`, `OpenCV` | Huấn luyện và suy luận phát hiện lửa (`lua` - Class 1) và khói (`khoi` - Class 0) |
| **Backend API** | `FastAPI 0.111`, `Uvicorn`, `WebSockets` | RESTful API hiệu năng cao và luồng truyền ảnh webcam trực tiếp qua WebSocket |
| **CSDL & ORM** | `SQLAlchemy 2.0`, `SQLite (WAL Mode)` | Quản lý người dùng, phiên webcam, tác vụ video, sự kiện cảnh báo và phiên bản mô hình |
| **Bảo mật & Mã hóa** | `Argon2id`, `Cryptography (Fernet)` | Băm mật khẩu chuẩn kháng GPU, mã hóa đối xứng AES-128 lưu trữ Zalo Bot Token |
| **MLOps Cloud** | `DagsHub MLflow 2.18`, `Kaggle API 2.2` | Theo dõi tham số/metrics, quản lý Model Registry, tự động kích hoạt GPU huấn luyện lại |
| **Trợ lý AI (RAG)** | `Google Gemini`, `sentence-transformers (E5)` | Chatbot RAG phân quyền, tra cứu ngữ nghĩa tài liệu PCCC và hướng dẫn vận hành |
| **Frontend SPA** | `React 19`, `TypeScript`, `Vite 6` | Giao diện Single Page Application hiện đại, tối ưu hóa render ở tần số khung hình cao |
| **Thiết kế & Giao diện** | `Fira Sans` + `Fira Code`, Dark Slate SOC | Bảng điều khiển giám sát an toàn với độ tương phản cao, tuân thủ Impeccable Craft Floor |
| **Đa phương tiện** | `FFmpeg`, `imageio-ffmpeg` | Đọc, giải mã video MP4 đa luồng và xuất video kết quả chuẩn codec H.264/AAC |
| **Triển khai & Tunnel** | `Docker Compose`, `Nginx 1.27 Alpine`, `Cloudflare Tunnel` | Đóng gói 5 container (`frontend`, `backend`, `worker`, `chatbot`, `cloudflared`), reverse proxy & HTTPS công khai tại `flareai.live` |

---

## ⚙️ 5. Yêu cầu môi trường & Cài đặt

### Yêu cầu hệ thống:
- **Hệ điều hành:** Windows 10/11, Linux (Ubuntu 20.04+), hoặc macOS.
- **Python:** Phiên bản `3.11+`
- **Node.js:** Phiên bản `20.19+` hoặc `22.12+` (kèm npm).
- **Phần cứng:** CPU tối thiểu 4 nhân, RAM 8GB (khuyến nghị GPU NVIDIA CUDA để tăng tốc suy luận).

### Hướng dẫn cài đặt từng bước:

#### Bước 1: Clone mã nguồn
```powershell
git clone https://github.com/NgThanhQuyen/Real_Time_Smoke_Fire_Detection_YOLO.git
cd Real_Time_Smoke_Fire_Detection_YOLO
```

#### Bước 2: Khởi tạo môi trường ảo Python & Cài thư viện Backend
```powershell
# Tạo môi trường ảo
python -m venv .venv

# Kích hoạt môi trường và cài đặt dependencies
.\.venv\Scripts\python.exe -m pip install --upgrade pip
.\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
```

#### Bước 3: Cài đặt thư viện Frontend
```powershell
cd frontend
npm install
cd ..
```

#### Bước 4: Cấu hình biến môi trường
Sao chép file cấu hình mẫu `.env.example` thành `.env`:
```powershell
Copy-Item .env.example .env
```
Mở file `.env` và điền các thông tin:
```ini
APP_ORIGIN=http://localhost:5173,https://flareai.live
API_ORIGIN=http://localhost:8000
PUBLIC_API_ORIGIN=https://flareai.live

# Kết nối Project Chatbot RAG riêng (LOCAL-RAG) khi chạy Docker Compose
CHATBOT_DIR=../../Project/LOCAL-RAG
CHATBOT_ENV_FILE=../../Project/LOCAL-RAG/.env
CLOUDFLARE_HOSTNAME=flareai.live

# Cấu hình DagsHub MLflow (Dành cho Admin Model)
MLFLOW_TRACKING_URI=https://dagshub.com/<username>/<repo>.mlflow
MLFLOW_TRACKING_USERNAME=<your_dagshub_username>
MLFLOW_TRACKING_PASSWORD=<your_dagshub_token>

# Cấu hình Kaggle API (Dành cho tính năng 1-Click Retrain)
KAGGLE_USERNAME=<your_kaggle_username>
KAGGLE_API_TOKEN=<your_kaggle_key>
```

#### Bước 5: Kiểm tra Checkpoint mô hình Baseline
Hệ thống nạp trực tiếp trọng số baseline chuẩn tại:
```text
models/final_sfd_yolo11n/
├── best.pt                 # Trọng số YOLO11n đã huấn luyện (5.25 MiB)
└── data.yaml               # Cấu hình 2 lớp chuẩn (0: smoke, 1: fire)
```
*(Backend `bootstrap.py` tự động đọc `data.yaml` nếu không có `labelmap.json`/`run_summary.json`, đảm bảo clone về là chạy ngay).*

---

## 🐳 6. Đóng gói & Triển khai bằng Docker + Cloudflare Named Tunnel

Hệ thống được đóng gói hoàn chỉnh thành cụm **5 container Docker** chạy đồng bộ trên mạng nội bộ `flare-network`, hợp nhất cả **FLARE Web/AI**, **Chatbot RAG (`LOCAL-RAG`)** và **Cloudflare Named Tunnel** (`https://flareai.live`) mà không cần mở nhiều terminal riêng lẻ:

```mermaid
flowchart LR
    Internet["Client Browser / Zalo"] -->|HTTPS| Tunnel["flare-cloudflared (Named Tunnel)"]
    Tunnel -->|HTTP :80| Nginx["flare-frontend (Nginx Alpine)"]
    Nginx -->|/ (Static Assets + widget.js)| SPA["React 19 SPA Build"]
    Nginx -->|/api/* & /api/realtime| Backend["flare-backend (FastAPI + YOLO11n)"]
    Nginx -->|/chatbot-api/*| Chatbot["flare-chatbot (LOCAL-RAG :8001)"]
    Worker["flare-worker (Video Queue Engine)"] -->|Shared Storage| Volume[("flare-runtime-data Volume")]
    Backend -->|Shared Storage| Volume
```

### 6.1. Thiết lập Cloudflare Named Tunnel (chỉ làm 1 lần duy nhất)
Sau khi tên miền (ví dụ `flareai.live`) đã ở trạng thái **Active** trên Cloudflare DNS và project chatbot `LOCAL-RAG` đã có sẵn `GEMINI_API_KEY` trong `.env`, bật **Docker Desktop** và chạy:

```powershell
.\scripts\setup-cloudflare-tunnel.ps1 -Hostname flareai.live
```

Script tự động thực hiện trọn gói:
- Mở link xác thực trình duyệt (`tunnel login`) để bạn bấm **Authorize** cho tên miền `flareai.live` (không cần nhập thẻ Zero Trust).
- Tạo Tunnel + gắn bản ghi DNS `flareai.live` và sinh chứng chỉ, file `config.yml` vào `runtime/cloudflared/` (đã nằm trong `.gitignore`).
- Cập nhật `APP_ORIGIN` và `PUBLIC_API_ORIGIN=https://flareai.live` trong `.env` (giúp cookie `Secure`, WebSocket và ảnh minh chứng Zalo `sendPhoto` hoạt động qua HTTPS).
- Tự build và khởi chạy đồng thời cả 5 container (`flare-backend`, `flare-worker`, `flare-chatbot`, `flare-frontend`, `flare-cloudflared`).

### 6.2. Khởi chạy, cập nhật & dừng hệ thống bằng 1 lệnh
Từ các lần sử dụng sau (kể cả sau khi chỉnh sửa code ở FLARE hoặc `LOCAL-RAG`):

```powershell
# Khởi chạy lại toàn bộ 5 container (nhanh, dùng lại image đã build)
docker compose up -d

# Build lại và khởi chạy khi vừa chỉnh sửa code (FLARE hoặc LOCAL-RAG)
docker compose up -d --build

# Tạm dừng toàn bộ dịch vụ (giữ nguyên container để bật lại nhanh)
docker compose stop

# Bật lại các container đang dừng
docker compose start

# Tắt và gỡ cụm container (GIỮ NGUYÊN dữ liệu volume flare-runtime-data & runtime/cloudflared)
docker compose down
```

> **Lưu ý an toàn dữ liệu:** Tuyệt đối **không** thêm cờ `-v` vào lệnh `docker compose down`, vì `-v` sẽ xóa Docker Volume `flare-runtime-data` (nơi chứa SQLite, ảnh evidence và khóa Zalo trong môi trường Docker). Bạn cũng có thể bấm nút **Stop / Start** trực tiếp trên nhóm `real_time_smoke_fire_detection_yolo` trong **Docker Desktop -> Containers**.

Sau khi khởi chạy thành công:
- **Giao diện Web & Chatbot công khai (HTTPS):** **`https://flareai.live`**
- **Giao diện Web & Chatbot cục bộ:** **`http://localhost`** (Cổng 80)
- **API Health Check:** **`http://localhost:8000/api/health`**

### 6.3. Theo dõi trạng thái & nhật ký Container
```powershell
# Kiểm tra trạng thái cả 5 container
docker compose ps

# Theo dõi log thời gian thực của toàn bộ hệ thống
docker compose logs -f

# Xem log riêng từng thành phần
docker compose logs -f backend
docker compose logs -f worker
docker compose logs -f chatbot
docker compose logs -f cloudflared
```

### 6.4. Tạo tài khoản Quản trị viên trong môi trường Docker
Môi trường Docker dùng CSDL riêng nằm trong volume `flare-runtime-data` (tách biệt với `runtime/db/app.sqlite3` khi chạy local dev `.venv`). Để tạo tài khoản quản trị cho web đang chạy qua Docker (`https://flareai.live`), thực thi trực tiếp vào container `flare-backend` *(mật khẩu tối thiểu 10 ký tự)*:
```powershell
# Tạo tài khoản Quản trị Vận hành (admin_ops)
docker exec -it flare-backend python -m backend.app.cli create-admin-ops --username admin_ops --password "<MatKhauTu10KyTu>"

# Tạo tài khoản Quản trị Mô hình (admin_model)
docker exec -it flare-backend python -m backend.app.cli create-admin-model --username admin_model --password "<MatKhauTu10KyTu>"
```
*(Bạn cũng có thể bỏ cờ `--password` để nhập mật khẩu tương tác có ẩn ký tự trên terminal).*

---

## 🗄️ 7. Cơ sở Dữ liệu & Xem Sơ đồ Thực thể Liên kết (ERD 21 Bảng) với DBeaver

Cơ sở dữ liệu của hệ thống được thiết kế theo chuẩn quan hệ chặt chẽ (Relational Schema) gồm **21 bảng** được liên kết bằng khóa ngoại (Foreign Keys), ràng buộc toàn vẹn dữ liệu (Constraints) và chỉ mục hiệu năng (Indexes). Hệ thống đã loại bỏ hoàn toàn các bảng cũ (như `telegram_credentials`), chuyển đổi 100% sang nền tảng **Zalo Bot**.

### 7.1. Hướng dẫn mở và xem Sơ đồ ERD trong DBeaver:
1. Tải và cài đặt phần mềm mã nguồn mở **[DBeaver Community](https://dbeaver.io/download/)**.
2. Mở DBeaver -> Menu **Database** -> **New Database Connection** -> Chọn **SQLite**.
3. Tại ô **Path**, bấm **Browse** và chọn file:
   ```text
   Real_Time_Smoke_Fire_Detection_YOLO/runtime/db/app.sqlite3
   ```
4. Bấm **Finish**. Trong bảng điều hướng bên trái:
   - Mở rộng kết nối `SQLite@app.sqlite3` -> Nhấp đúp vào thư mục **Tables**.
   - Chuyển sang tab **Diagram** ở thanh công cụ chính để xem toàn cảnh **Sơ đồ Thực thể Liên kết (ERD)** trực quan với đầy đủ các đường liên kết giữa các bảng.

### 7.2. Phân nhóm các bảng trong hệ thống:
- **Người dùng & Phân quyền (RBAC):** `users`, `user_roles`, `user_profiles`, `auth_sessions`.
- **Giám sát Camera IP & Thông báo:** `cameras`, `zalo_credentials`, `alert_events`, `notification_logs`.
- **Phân tích Video Tải lên:** `video_jobs`, `detections`, `bounding_boxes`, `evidence_snapshots`.
- **Giám sát Webcam Thời gian thực:** `realtime_sessions`, `realtime_events`, `realtime_evidence`, `realtime_notification_logs`.
- **Chu trình MLOps & Active Learning:** `feedback`, `feedback_reviews`, `model_versions`, `benchmark_runs`, `benchmark_comparisons`, `retrain_runs`.

---

## 🚀 8. Khởi chạy Thủ công trong Môi trường Dev (Local Development)

Mở các cửa sổ terminal tại thư mục gốc của dự án:

### Cửa sổ 1: Khởi động Backend API Server (FastAPI)
```powershell
.\.venv\Scripts\python.exe -m uvicorn backend.app.main:app --host localhost --port 8000 --reload
```
*(Kiểm tra kết nối: `http://localhost:8000/api/health`)*

### Cửa sổ 2: Khởi động Video Worker ngầm
```powershell
.\.venv\Scripts\python.exe -m backend.app.worker
```
*(Tiến trình này nhận tác vụ từ SQLite Queue, chạy suy luận YOLO và xuất video MP4 gắn box).*

### Cửa sổ 3: Khởi động Frontend Dev Server (React 19)
```powershell
cd frontend
npm run dev
```

Truy cập hệ thống tại: **`http://localhost:5173`**

*(Tùy chọn) Khi chạy ở chế độ Dev cục bộ (`npm run dev`), Vite đã cấu hình proxy `/chatbot-api` sang `http://127.0.0.1:8001/api`. Nếu muốn thử Trợ lý Flare AI Chatbot mà không dùng `docker compose` ở repo này, chỉ cần khởi chạy thêm `LOCAL-RAG` tại cổng `8001`:*
```powershell
# Chạy trong thư mục dự án LOCAL-RAG (ví dụ F:\6\Project\LOCAL-RAG)
docker compose up -d
```

---

## 🎨 9. Trải nghiệm Giao diện & Khả năng Tiếp cận (UI/UX & Accessibility)

Giao diện FLARE được thiết kế theo tiêu chuẩn công nghiệp hiện đại, tập trung vào khả năng phát hiện nhanh, công thái học (ergonomics) và độ chính xác cao:

- 🌓 **Chế độ Sáng / Tối (Light & Dark Mode):** Nút chuyển đổi nhanh trên thanh điều hướng (`TopNavbar`) cho phép người dùng tùy biến giao diện phù hợp với điều kiện ánh sáng xung quanh. Mặc định là Dark Slate tối ưu cho phòng điều khiển an ninh (SOC), và Light Theme thanh lịch cho môi trường văn phòng. Lựa chọn được tự động lưu vào `localStorage` (`theme`).
- 🌐 **Hỗ trợ Song ngữ Toàn diện (Vietnamese & English):** Tích hợp từ điển đa ngôn ngữ (`i18n.ts`), chuyển đổi 1-chạm giữa Tiếng Việt và Tiếng Anh trên toàn bộ hệ thống (Landing Page, Bảng điều khiển, Hướng dẫn, và Form nhập liệu).
- 🔥 **Linh vật Mascot Bé Lửa & Trang Giới thiệu (Landing Page):** Trang chủ với video Mascot ngọn lửa hoạt hình định dạng WebM trong suốt, giới thiệu chi tiết kiến trúc, các cột mốc công nghệ và nút truy cập nhanh tính năng.
- 🎯 **Mã màu ngữ nghĩa nghiêm ngặt (Safety-First UX):** 
  - **Lửa (`lua` - Class 1):** Màu đỏ cam cảnh báo khẩn (`#d95143`), độ tương phản cao.
  - **Khói (`khoi` - Class 0):** Màu xanh dương nhận diện đặc thù (`#3f8de7`), phân biệt rõ với lửa.

---

## 👤 10. Phân quyền & Khởi tạo tài khoản Quản trị viên

Hệ thống thiết lập nguyên tắc bảo mật: **Tài khoản quản trị viên không được phép đăng ký qua giao diện Web**. Chúng được tạo riêng biệt thông qua công cụ dòng lệnh (CLI):

```powershell
# 1. Tạo tài khoản Quản trị Vận hành (admin_ops)
.\.venv\Scripts\python.exe -m backend.app.cli create-admin-ops --username admin_ops --password "YourPassword123"

# 2. Tạo tài khoản Quản trị Mô hình (admin_model)
.\.venv\Scripts\python.exe -m backend.app.cli create-admin-model --username admin_model --password "YourPassword123"
```
*(Bạn cũng có thể bỏ cờ `--password` để nhập mật khẩu có ẩn ký tự trực tiếp trên terminal).*

### Ma trận phân quyền hệ thống:
| Tính năng | Khách (`guest`) | Người dùng (`user`) | Vận hành (`admin_ops`) | Mô hình (`admin_model`) |
|---|:---:|:---:|:---:|:---:|
| Tra cứu hỏi đáp an toàn PCCC & Thoát hiểm | ✅ | ✅ | ✅ | ✅ |
| Bật webcam giám sát & Tải video phân tích | ❌ | ✅ | ✅ | ✅ |
| Kết nối & Quản lý Camera IP đa khu vực (CCTV & Phone) | ❌ | ✅ | ❌ *(Bảo mật riêng tư)* | ❌ |
| Kết nối Bot Zalo nhận cảnh báo tức thì | ❌ | ✅ | ✅ | ✅ |
| Gửi phản hồi báo sai (Feedback Loop) | ❌ | ✅ | ✅ | ✅ |
| Giám sát Feed sự kiện realtime & Bằng chứng | ❌ | ❌ | ✅ | ❌ |
| Xem số lượng Camera liên kết của mỗi người dùng | ❌ | ❌ | ✅ | ❌ |
| Quản lý hàng đợi video & Duyệt tài khoản | ❌ | ❌ | ✅ | ❌ |
| Canvas SVG gán nhãn lại Bounding Box | ❌ | ❌ | ❌ | ✅ |
| 1-Click Retrain trên Kaggle GPU API | ❌ | ❌ | ❌ | ✅ |
| Quản lý DagsHub MLflow & Tải Model ứng viên | ❌ | ❌ | ❌ | ✅ |
| Kiểm định đối soát Golden Test Set (3.857 ảnh)| ❌ | ❌ | ❌ | ✅ |
| Kích hoạt Model mới (Zero Downtime) / Rollback| ❌ | ❌ | ❌ | ✅ |

---

## 📱 11. Hướng dẫn kết nối Bot Zalo Cảnh báo

Hệ thống hỗ trợ gửi cảnh báo tức thì kèm ảnh minh chứng qua Zalo theo quy trình 6 bước chính thức:
1. Mở ứng dụng Zalo trên điện thoại hoặc máy tính -> Tìm kiếm **Zalo Bot Manager**.
2. Mở ứng dụng con **Bot Creator**.
3. Chọn **Tạo Bot** và đặt tên cho Bot cảnh báo.
4. Nhận **Bot Token** qua tin nhắn thông báo của Zalo.
5. Gửi một tin nhắn bất kỳ cho bot vừa tạo (để backend tự động phát hiện mã cuộc trò chuyện `chat_id`).
6. Đăng nhập website FLARE, vào mục **Hồ sơ và thiết bị cá nhân**, dán Bot Token vào ô nhập và nhấn **"Kết nối bot Zalo"**. Backend sẽ gửi tin nhắn thử nghiệm và chuyển trạng thái sang **ĐÃ XÁC MINH**.

---

## 📹 12. Hướng dẫn kết nối Camera IP & Biến Điện thoại thành Camera

Hệ thống cho phép kết nối song song nhiều Camera IP hoặc biến smartphone Android/iOS thành camera phát hiện cháy nổ từ xa:

### 12.1. Biến điện thoại Android thành Camera IP
1. Cài đặt ứng dụng miễn phí **`IP Webcam`** (tác giả *Pavel Khlebovich*) từ CH Play.
2. Mở app, cuộn xuống dưới cùng và chọn **`Start server`**.
3. Lấy địa chỉ IPv4 hiển thị trên màn hình (dạng `http://192.168.1.x:8080`).
4. Trên web FLARE, vào tab **"Camera giám sát"** -> Bấm **`+ Thêm camera mới`** -> Điền Tên khu vực (ví dụ: *Phòng khách, Hầm xe...*) và dán địa chỉ IP vào để kết nối. *(Lưu ý: Điện thoại và máy tính chạy FLARE phải kết nối chung một mạng Wi-Fi LAN).*

### 12.2. Biến iPhone / iPad (iOS) thành Camera IP
1. Cài app **`IP Camera Lite`** (ShenZhen Fuvision Electronics) từ App Store.
2. Mở app, cấp quyền truy cập Camera & Mạng cục bộ (*Local Network*), bật phát Wi-Fi streaming.
3. Lấy đường dẫn URL hiển thị trên iPhone và dán vào hộp thoại Thêm camera của FLARE.

### 12.3. Kết nối Camera IP / CCTV chuyên dụng (Ezviz, Imou, Hikvision, Dahua...)
- **Tìm địa chỉ IP của camera:** Tra cứu trong phần *Cài đặt mạng/Thiết bị* của app quản lý camera, hoặc đăng nhập modem Wi-Fi (`192.168.1.1` - mục DHCP Client List), hoặc dùng tool dò IP chính hãng (**SADP Tool** cho Hikvision, **Config Tool** cho Dahua, hoặc app **Fing**).
- **Định dạng kết nối:** Hỗ trợ HTTP MJPEG (`http://IP:PORT/mjpeg`), HTTP có tài khoản (`http://admin:pass@IP:8080`) hoặc chuẩn RTSP (`rtsp://admin:pass@IP:554/...`).
- **Bảo mật quyền riêng tư:** Quản trị viên (`admin_ops`) **tuyệt đối không xem được live stream** từ camera riêng tư của người dùng, chỉ nhận ảnh bằng chứng đóng băng khi có phát hiện hỏa hoạn.

---

## 🔄 13. Chu trình MLOps Khép kín & Kiểm định Mô hình

```mermaid
sequenceDiagram
    autonumber
    actor User as Người dùng (Web)
    actor AdminModel as Quản trị viên Mô hình
    participant Web as FLARE Web Server
    participant Kaggle as Kaggle GPU Cloud
    participant MLflow as DagsHub MLflow
    participant Bench as Golden Test Benchmark

    User->>Web: Báo sai trên khung hình (False Positive / False Negative)
    AdminModel->>Web: Dùng Canvas SVG vẽ lại Box hoặc gán nhãn Background
    AdminModel->>Web: Bấm "Kích hoạt Huấn luyện lại trên Kaggle"
    Web->>Kaggle: Đóng gói dữ liệu bù + Tự động push Kaggle Kernel
    Kaggle->>Kaggle: Fine-tune YOLO11n trên GPU T4 (Mixed Precision)
    Kaggle->>MLflow: Ghi nhận Precision/Recall/mAP50 & Upload best.pt
    AdminModel->>Web: Xem danh sách Run trên MLflow -> Bấm "Tải về hệ thống"
    AdminModel->>Bench: Chạy kiểm định đối soát trên 3.857 ảnh thực tế
    Bench-->>AdminModel: Trả về so sánh Delta Metrics & Phán quyết (Improved / Regressed)
    AdminModel->>Web: Bấm "Kích hoạt mô hình" (Zero Downtime Swap / 1-Click Rollback)
```

1. **Active Learning Feedback Loop:** Người dùng báo sai trực tiếp trên trình phát video hoặc phiên webcam. Dữ liệu bao gồm tọa độ box cũ, ảnh chụp gốc độ phân giải cao và loại lỗi.
2. **SVG Canvas Annotation Editor:** Cho phép Admin vẽ, kéo, chỉnh sửa box với độ chính xác từng pixel, hoặc đánh dấu mẫu âm tính cứng (Hard Negative / Background) để giảm thiểu triệt để tình trạng báo động giả.
3. **Automated Kaggle GPU Retrain:** Backend tự động sinh Jupyter Notebook, mã hóa base64 tập dữ liệu phản hồi, gọi Kaggle API đẩy kernel lên GPU Tesla T4 để huấn luyện tăng cường.
4. **DagsHub MLflow Tracking:** Theo dõi thời gian thực các đường cong học tập, ma trận nhầm lẫn (confusion matrix), tham số huấn luyện và lưu trữ tập trung file trọng số `best.pt`.
5. **Golden Test Set Benchmark:** Bộ dữ liệu kiểm định độc lập gồm **3.857 ảnh thực tế** gán nhãn chuẩn. Hệ thống tự động chạy đối soát giữa mô hình ứng viên và mô hình hiện tại, hiển thị bảng so sánh delta các chỉ số $mAP_{50}$, $mAP_{50-95}$, $Precision$, $Recall$.
6. **Zero Downtime Activation & Rollback:** Thay thế mô hình suy luận trên RAM ngay lập tức mà không cần khởi động lại máy chủ. Bất kỳ lúc nào phát hiện sai lệch, Admin có thể Rollback về checkpoint Baseline chỉ với 1 cú click.

---

## 🤖 14. Trợ lý Thông minh Flare AI (Actionable Local RAG Co-pilot)

Hệ thống tích hợp trợ lý ảo thông minh hoạt động độc lập qua Chat Widget đóng gói chuẩn Shadow DOM, mang lại trải nghiệm hỗ trợ và tương tác thời gian thực vượt trội:

### 14.1. Linh vật Mascot Hoạt họa & Kéo thả Tự do (Interactive Draggable Mascot)
- **Hoạt ảnh Alpha WebM:** Chú linh vật ngọn lửa Mascot cử động sinh động với nền trong suốt (Alpha Channel), vẫy tay và thở nhẹ nhàng theo nhịp.
- **Kéo thả tự do (Draggable):** Người dùng có thể nhấn giữ chuột trái để kéo chú mascot đến bất kỳ vị trí thuận tiện nào trên màn hình laptop/máy tính. Tọa độ được tự động lưu lại vào `localStorage` (`flare_mascot_pos`), giúp giữ nguyên vị trí ở các lần truy cập sau.
- **Bong bóng chào & Gợi ý nhanh (Dynamic Suggestion Pills):** Tự động hiển thị các câu hỏi gợi ý phù hợp nhất với vai trò tài khoản hiện tại, hỗ trợ bấm 1-chạm để hỏi ngay.

### 14.2. Ra lệnh bằng Giọng nói Tiếng Việt (Voice-to-Action)
- **Tích hợp Web Speech API:** Tự động nhận diện giọng nói tiếng Việt chuẩn xác (`vi-VN`) trực tiếp trên trình duyệt mà không cần cài thêm plugin ngoài.
- **Nút Mic thu âm & Sóng âm trực quan:** Nút microphone chuyên dụng (`flare-btn-mic`) đi kèm hiệu ứng sóng âm nhấp nháy 4 cột thời gian thực (`flare-voice-wave`) khi đang lắng nghe.
- **Realtime Voice Transcript & Auto-Submit:** Tự động phiên âm giọng nói hiển thị trực tiếp vào ô nhập liệu và kích hoạt gửi lệnh ngay sau khi người dùng dứt câu (~350ms).

### 14.3. Hiệu ứng Chữ Đánh máy Streaming (Typewriter Streaming Text)
- **Streaming từng ký tự:** Nội dung câu trả lời của trợ lý ảo xuất hiện tuần tự mượt mà theo phong cách máy đánh chữ (Typewriter) đi kèm con trỏ nhấp nháy (`flare-cursor`), mang lại cảm giác phản hồi tự nhiên, sống động như đang trò chuyện với chuyên gia thật.
- **Tốc độ gõ thích ứng (Adaptive Speed):** Tự động điều chỉnh tốc độ nhảy chữ dựa trên độ dài đoạn phản hồi, tối ưu hóa thời gian chờ đợi.
- **Tính năng Instant Skip (Click-to-Skip):** Người dùng có thể click trực tiếp vào bong bóng tin nhắn bất kỳ lúc nào để bỏ qua hiệu ứng đánh máy và hiển thị trọn vẹn toàn bộ câu trả lời ngay lập tức.

### 14.4. Trợ lý Điều khiển Giao diện Hai chiều (Actionable AI Co-pilot)
Flare AI không dừng lại ở việc đọc tài liệu thụ động mà có khả năng **trực tiếp điều khiển các chức năng trên giao diện Web FLARE**:
- **Tự động thêm Camera IP (`ADD_CAMERA`):** Bóc tách thông minh địa chỉ IP/URL, vị trí phòng và tên camera từ câu nói/câu hỏi của người dùng (ví dụ: *"Thêm camera IP 192.168.1.50 vào phòng ngủ"*), tự động chuyển sang tab Camera, mở modal và điền sẵn toàn bộ tham số vào ô nhập liệu.
- **Kích hoạt luồng Webcam (`TOGGLE_WEBCAM`):** Tự động chuyển sang màn hình Webcam trực tiếp và bật camera laptop giám sát theo khẩu lệnh.
- **Điều hướng tab tức thời (`NAVIGATE`):** Chuyển đổi giữa các phân hệ `videos`, `realtime`, `cameras`, `profile`, `events` theo yêu cầu.
- **Thẻ hành động tương tác (Action Card):** Xuất hiện nút bấm tương tác trực quan `⚡ Thao tác hệ thống` ngay dưới bong bóng chat, cho phép người dùng click thực thi lại bất kỳ lúc nào.

### 14.5. Phân quyền tri thức & Bảo mật cách ly lịch sử
- **Khách vãng lai (`guest`):** Được tư vấn kỹ năng an toàn PCCC, hướng dẫn thoát nạn nhà cao tầng, cách dùng bình chữa cháy CO2/bột và gọi số khẩn cấp 114 theo quy chuẩn C07 Bộ Công an. Lịch sử chat được lưu tạm trên RAM, **tự động xóa trắng khi F5 hoặc Đăng xuất** để bảo vệ quyền riêng tư.
- **Tài khoản đăng nhập (`user`, `admin_ops`, `admin_model`):** Nhận hướng dẫn riêng theo thẩm quyền (hướng dẫn kết nối Bot Zalo, biến điện thoại Android/iOS thành camera IP, tra cứu IP camera CCTV...), lịch sử chat được lưu trữ riêng biệt theo `userId` trong trình duyệt (`localStorage`), không bị rò rỉ giữa các tài khoản.
- **Bảo mật phân quyền 2 lớp:**
  - *Lớp 1 (Metadata Filtering):* Lọc vector cứng tại kho vector, khách vãng lai không thể đọc tài liệu quản trị nội bộ.
  - *Lớp 2 (Persona Steering):* Tinh chỉnh phong cách trả lời thân thiện, lịch sự mời đăng nhập khi người dùng hỏi các tính năng nâng cao.

---

## 🔒 15. Cam kết Bảo mật & Quyền riêng tư (Security & Privacy)

- **Nguyên tắc riêng tư Webcam & Camera IP:** Hệ thống **tuyệt đối không ghi hình lén hoặc lưu trữ luồng video trực tiếp** của người dùng. Khung hình chỉ được nạp lên bộ nhớ RAM để suy luận từng frame và giải phóng ngay sau đó. Quản trị viên vận hành (`admin_ops`) **không có quyền xem live stream** từ camera hay webcam của người dùng; chỉ ảnh chụp đóng băng tại đúng khoảnh khắc chốt cảnh báo cháy thật (kèm bounding box) mới được gửi về hệ thống để phục vụ điều phối cứu nạn khẩn cấp.
- **Ẩn thông tin kết nối nhạy cảm:** Địa chỉ IP / URL camera trên giao diện người dùng được mã hóa hiển thị dạng bảo mật (`••••••••••••`) kèm nút con mắt (👁️) để chống nhìn trộm màn hình.
- **Bảo mật định danh:** Mật khẩu được mã hóa an toàn bằng thuật toán `Argon2id` (chuẩn IETF kháng GPU/ASIC). Session token quản lý dạng mã băm SHA-256 trong CSDL. Bot Token Zalo của người dùng được mã hóa đối xứng bằng thuật toán `Fernet (AES-128-CBC)`.
- **An toàn tài khoản quản trị:** Không có API đăng ký tài khoản Admin qua giao diện web. Mọi thao tác cấp quyền quản trị đều bắt buộc thực hiện có xác thực qua CLI máy chủ.

---

## 📂 16. Cấu trúc thư mục dự án

```text
Real_Time_Smoke_Fire_Detection_YOLO/
├── backend/
│   ├── app/
│   │   ├── api/                 # Endpoints REST API & WebSocket (admin, user, cameras, realtime, auth)
│   │   ├── inference/           # Thuật toán làm mịn box, theo dõi sự kiện đa khung và điều phối model
│   │   ├── benchmark_service.py # Dịch vụ kiểm định đối soát trên Golden Test Set (3.857 ảnh)
│   │   ├── mlflow_service.py    # Dịch vụ kết nối DagsHub MLflow Model Registry
│   │   ├── retrain_service.py   # Dịch vụ đóng gói dữ liệu phản hồi & kích hoạt Kaggle GPU API
│   │   ├── worker/              # Tiến trình ngầm xử lý phân tích và xuất video MP4
│   │   ├── bootstrap.py         # Khởi tạo CSDL SQLite và nạp baseline model
│   │   ├── cli.py               # Lệnh dòng lệnh quản trị (tạo tài khoản admin)
│   │   ├── config.py            # Cấu hình biến môi trường và runtime paths
│   │   ├── models.py            # SQLAlchemy Database Models
│   │   ├── security.py          # Module mã hóa Argon2id & Fernet
│   │   └── zalo.py              # Tích hợp Zalo Bot Notification API
│   ├── tests/                   # Bộ kiểm thử tự động pytest (cameras, benchmark, retrain, auth)
│   ├── Dockerfile               # Dockerfile tối ưu hóa cho Backend & Worker
│   └── requirements.txt         # Danh mục thư viện Python backend
├── frontend/
│   ├── public/
│   │   ├── mascot_avatar.png    # Avatar robot Bé Lửa
│   │   ├── mascot_flare.webm    # Mascot hoạt hình định dạng WebM trong suốt
│   │   └── widget.js            # Bundle widget trợ lý ảo Flare AI (Local RAG)
│   ├── src/
│   │   ├── AnnotationEditor.tsx # Canvas SVG gán nhãn và chỉnh sửa Bounding Box
│   │   ├── App.tsx              # Component trung tâm và điều phối giao diện 3 phân hệ
│   │   ├── AuthModal.tsx        # Popup đăng nhập / đăng ký nổi bật
│   │   ├── Footer.tsx           # Chân trang thông tin đề tài, tiêu chuẩn PCCC & liên hệ
│   │   ├── LandingPageView.tsx  # Trang chủ giới thiệu tính năng người dùng & CTA
│   │   ├── TopNavbar.tsx        # Thanh điều hướng trên cùng, chuyển theme & ngôn ngữ
│   │   ├── i18n.ts              # Từ điển song ngữ Tiếng Việt & Tiếng Anh
│   │   ├── api.ts               # HTTP client kết nối backend API
│   │   ├── styles.css           # Design Tokens & Stylesheet Dark/Light Theme
│   │   └── types.ts             # Định nghĩa kiểu dữ liệu TypeScript
│   ├── Dockerfile               # Multi-stage Dockerfile cho Frontend
│   ├── nginx.conf               # Cấu hình Nginx reverse proxy API, WebSocket & Chatbot (/chatbot-api/)
│   ├── package.json
│   └── vite.config.ts
├── models/
│   └── final_sfd_yolo11n/
│       ├── best.pt              # Trọng số YOLO11n baseline
│       └── data.yaml            # Cấu hình lớp (0: smoke, 1: fire)
├── notebooks/
│   └── model_training/
│       └── smoke-fire-detection-yolo11n-final.ipynb # Notebook train & đánh giá chính
├── assets/
│   └── demo/                    # Ảnh giao diện thực tế & video dự đoán minh họa README
├── data/
│   └── test_benchmark/          # Cấu trúc thư mục Golden Test Set kiểm định đối soát
├── scripts/
│   └── setup-cloudflare-tunnel.ps1 # Thiết lập Cloudflare Named Tunnel 1 lần cho flareai.live
├── docker-compose.yml           # Khởi chạy 1 lệnh cụm Frontend, Backend, Worker, Chatbot và Cloudflared
├── .dockerignore                # Loại trừ file nhạy cảm và cache khi đóng gói Docker
├── .env.example                 # Mẫu cấu hình biến môi trường
├── .gitignore                   # Loại trừ báo cáo cá nhân, dữ liệu runtime, checkpoint phụ và key nhạy cảm
└── README.md                    # Tài liệu kỹ thuật chính của dự án
```

---

## 📜 17. Tác giả & Thông tin Đồ án

- **Đồ án Khóa luận tốt nghiệp:** Ứng dụng mô hình YOLO và chiến lược tối ưu hóa dữ liệu trong xây dựng hệ thống cảnh báo hỏa hoạn thời gian thực (FLARE).
- **Tác giả:** Nguyễn Thanh Quyền — Khoa Công nghệ Thông tin, Trường ĐH Công nghiệp TP.HCM (IUH).
