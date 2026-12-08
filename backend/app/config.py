# ==============================================================================
# HỆ THỐNG PHÁT HIỆN KHÓI & LỬA THỜI GIAN THỰC (FLARE - REAL-TIME SMOKE & FIRE)
# File: backend/app/config.py
# Mô tả: Quản lý cấu hình toàn cục của hệ thống (Settings), nạp biến môi trường từ .env,
#       thiết lập đường dẫn thư mục lưu trữ (runtime), cấu hình ngưỡng nhận diện YOLO
#       và thuật toán sliding window lọc cảnh báo giả.
# ==============================================================================

from __future__ import annotations

import os
import sys
from dataclasses import dataclass
from pathlib import Path

from dotenv import load_dotenv

# Đảm bảo PyTorch DLL và OpenMP được khởi tạo đúng trên Windows trước khi bất kỳ module nào nạp OpenCV (cv2)
os.environ["KMP_DUPLICATE_LIB_OK"] = "TRUE"
_torch_lib = Path(sys.prefix) / "Lib" / "site-packages" / "torch" / "lib"
if _torch_lib.is_dir() and hasattr(os, "add_dll_directory"):
    try:
        os.add_dll_directory(str(_torch_lib))
    except Exception:
        pass
try:
    import torch  # Nạp sớm c10.dll tránh WinError 1114 trên môi trường Windows
except Exception:
    pass

ROOT = Path(__file__).resolve().parents[2]
load_dotenv(ROOT / ".env")

# Thư mục chứa dữ liệu runtime động (CSDL SQLite, video tải lên, video kết quả, ảnh minh chứng)
RUNTIME = ROOT / "runtime"
os.environ.setdefault("YOLO_CONFIG_DIR", str(RUNTIME / "ultralytics"))
(RUNTIME / "ultralytics").mkdir(parents=True, exist_ok=True)
DATABASE_PATH = RUNTIME / "db" / "app.sqlite3"
INITIAL_MODEL_RELATIVE = "models/final_sfd_yolo11n/best.pt"
INITIAL_MODEL_DIR = ROOT / "models" / "final_sfd_yolo11n"


@dataclass(frozen=True)
class Settings:
    """Lớp quản lý các tham số cấu hình hệ thống (Settings):
    Bao gồm cấu hình mạng (origins), ràng buộc video, ngưỡng mô hình AI,
    thuật toán sliding window lọc cảnh báo, bảo mật và tích hợp MLflow."""
    app_origin: str = os.getenv("APP_ORIGIN", "http://localhost:5173")
    api_origin: str = os.getenv("API_ORIGIN", "http://localhost:8000")
    public_api_origin: str = os.getenv("PUBLIC_API_ORIGIN", "").rstrip("/")
    max_video_seconds: float = float(os.getenv("MAX_VIDEO_SECONDS", "30"))
    max_video_bytes: int = int(os.getenv("MAX_VIDEO_BYTES", str(50 * 1024 * 1024)))
    
    # Cấu hình kích thước ảnh đầu vào mô hình YOLO và các ngưỡng nhận diện
    model_image_size: int = int(os.getenv("MODEL_IMAGE_SIZE", "832"))
    detection_confidence: float = float(os.getenv("DETECTION_CONFIDENCE", "0.35"))
    detection_iou: float = float(os.getenv("DETECTION_IOU", "0.6"))
    
    # Các tham số của thuật toán cửa sổ trượt (Sliding Window) chống cảnh báo ảo:
    # - event_window_seconds: Độ rộng cửa sổ thời gian quan sát (1.5s)
    # - event_trigger_ratio: Tỷ lệ frame xuất hiện khói/lửa để kích hoạt sự kiện (60%)
    # - event_release_ratio: Tỷ lệ frame giảm xuống để kết thúc sự kiện (25%)
    # - event_min_seconds: Thời lượng tối thiểu của một sự kiện hợp lệ (0.7s)
    # - event_merge_gap_seconds: Khoảng cách tối đa giữa 2 đợt phát hiện để gộp thành 1 sự kiện (1.0s)
    event_window_seconds: float = float(os.getenv("EVENT_WINDOW_SECONDS", "1.5"))
    event_trigger_ratio: float = float(os.getenv("EVENT_TRIGGER_RATIO", "0.6"))
    event_release_ratio: float = float(os.getenv("EVENT_RELEASE_RATIO", "0.25"))
    event_min_seconds: float = float(os.getenv("EVENT_MIN_SECONDS", "0.7"))
    event_merge_gap_seconds: float = float(os.getenv("EVENT_MERGE_GAP_SECONDS", "1.0"))
    
    ffmpeg_path: str = os.getenv("FFMPEG_PATH", "")
    app_encryption_key: str = os.getenv("APP_ENCRYPTION_KEY", "")
    mlflow_tracking_uri: str = os.getenv("MLFLOW_TRACKING_URI", "")
    mlflow_tracking_username: str = os.getenv("MLFLOW_TRACKING_USERNAME", "")
    mlflow_tracking_password: str = os.getenv("MLFLOW_TRACKING_PASSWORD", "")

    @property
    def allowed_origins(self) -> list[str]:
        """Tập hợp các domain hợp lệ cho CORS và WebSocket."""
        origins: list[str] = [
            "http://localhost",
            "http://localhost:80",
            "http://127.0.0.1",
            "http://127.0.0.1:80",
        ]
        for part in self.app_origin.split(","):
            val = part.strip().rstrip("/")
            if val and val not in origins:
                origins.append(val)
        for part in self.api_origin.split(","):
            val = part.strip().rstrip("/")
            if val and val not in origins:
                origins.append(val)
        pub = self.public_api_origin.strip().rstrip("/")
        if pub and pub not in origins:
            origins.append(pub)
        return origins


settings = Settings()


def prepare_runtime() -> None:
    """Tạo cấu trúc các thư mục cần thiết trong runtime/ nếu chưa tồn tại."""
    for relative in (
        "db",
        "uploads",
        "rendered",
        "evidence",
        "feedback",
        "exports",
        "models",
        "ultralytics",
        "tmp",
    ):
        (RUNTIME / relative).mkdir(parents=True, exist_ok=True)
    os.environ.setdefault("YOLO_CONFIG_DIR", str(RUNTIME / "ultralytics"))


def runtime_file(relative: str) -> Path:
    """Giải quyết đường dẫn file an toàn bên trong runtime/, ngăn chặn tấn công Path Traversal."""
    candidate = (RUNTIME / relative).resolve()
    if not candidate.is_relative_to(RUNTIME.resolve()):
        raise ValueError("Đường dẫn media không hợp lệ")
    return candidate

