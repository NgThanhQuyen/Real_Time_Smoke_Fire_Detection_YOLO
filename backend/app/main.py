# ==============================================================================
# HỆ THỐNG PHÁT HIỆN KHÓI & LỬA THỜI GIAN THỰC (FLARE - REAL-TIME SMOKE & FIRE)
# File: backend/app/main.py
# Mô tả: Điểm khởi động ứng dụng FastAPI chính, tích hợp middleware bảo mật CORS,
#       kiểm soát nguồn yêu cầu (Origin Check chống CSRF), vòng đời ứng dụng (lifespan),
#       và định tuyến các phân hệ người dùng (Auth, User, Cameras, Realtime, Ops, Model Admin).
# ==============================================================================

from __future__ import annotations

import os
import sys
from pathlib import Path

# Khởi tạo đường dẫn DLL của PyTorch và thiết lập OpenMP ngay đầu tiến trình trên Windows
# Tránh xung đột WinError 1114 khi nạp thư viện OpenCV (cv2) và PyTorch cùng lúc.
os.environ["KMP_DUPLICATE_LIB_OK"] = "TRUE"
_torch_lib = Path(sys.prefix) / "Lib" / "site-packages" / "torch" / "lib"
if _torch_lib.is_dir() and hasattr(os, "add_dll_directory"):
    try:
        os.add_dll_directory(str(_torch_lib))
    except Exception:
        pass
try:
    import torch
except Exception:
    pass

from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import delete
from sqlalchemy.orm import Session

# Import các router phân hệ quản trị và người dùng
from .api.admin import model_admin, ops
from .api.auth import router as auth_router
from .api.cameras import router as cameras_router
from .api.realtime import router as realtime_router
from .api.user import router as user_router
from .bootstrap import initialize_database
from .config import settings
from .db import SessionLocal
from .models import AuthSession


def clear_auth_sessions(db: Session) -> None:
    """Xóa toàn bộ các phiên đăng nhập cũ trong CSDL khi máy chủ khởi động lại,
    đảm bảo tính toàn vẹn và an toàn phiên làm việc."""
    db.execute(delete(AuthSession))


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Quản lý vòng đời ứng dụng FastAPI:
    - Khi khởi động: Tự động chạy migration, khởi tạo dữ liệu CSDL chuẩn, xóa phiên cũ.
    - Khi tắt máy: Giải phóng tài nguyên."""
    initialize_database()
    with SessionLocal.begin() as db:
        clear_auth_sessions(db)
    yield


# Khởi tạo ứng dụng FastAPI với tiêu đề và cơ chế quản lý vòng đời
app = FastAPI(title="Fire Alert YOLO11", lifespan=lifespan)

# Thiết lập middleware CORS kiểm soát chặt chẽ các domain được phép truy cập
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
    allow_headers=["Content-Type"],
)


@app.middleware("http")
async def check_origin(request: Request, call_next):
    """Middleware kiểm tra Origin của các yêu cầu làm thay đổi dữ liệu (POST, PUT, PATCH, DELETE)
    nhằm phòng chống triệt để tấn công Cross-Site Request Forgery (CSRF)."""
    if request.method in {"POST", "PUT", "PATCH", "DELETE"}:
        origin = request.headers.get("origin")
        if origin and origin.rstrip("/") not in settings.allowed_origins:
            return JSONResponse(status_code=403, content={"detail": "Nguồn yêu cầu không hợp lệ"})
    return await call_next(request)


# Gắn kết các router chức năng của hệ thống
app.include_router(auth_router)       # Phân hệ xác thực (Đăng ký, Đăng nhập, Đăng xuất, Thông tin tài khoản)
app.include_router(user_router)       # Phân hệ người dùng thường (Tải video, xem kết quả, feedback, cấu hình Zalo)
app.include_router(cameras_router)    # Phân hệ camera giám sát IP (RTSP, HTTP MJPEG stream & snapshot)
app.include_router(realtime_router)   # Phân hệ phát hiện thời gian thực qua Webcam (WebSocket)
app.include_router(ops)               # Phân hệ quản trị vận hành (Admin Ops: xem sự kiện, gửi cảnh báo khẩn)
app.include_router(model_admin)       # Phân hệ quản trị mô hình (Admin Model: gán nhãn, chỉnh box, xuất dataset huấn luyện)


@app.get("/api/health")
def health():
    """Endpoint kiểm tra trạng thái sức khỏe của ứng dụng (dùng cho Docker HEALTHCHECK & giám sát hệ thống)."""
    return {"status": "ok"}

