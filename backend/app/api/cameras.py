# ==============================================================================
# HỆ THỐNG PHÁT HIỆN KHÓI & LỬA THỜI GIAN THỰC (FLARE - REAL-TIME SMOKE & FIRE)
# File: backend/app/api/cameras.py
# Mô tả: Quản lý danh sách Camera IP giám sát an ninh (RTSP, HTTP MJPEG stream & snapshot),
#       chuẩn hóa URL luồng camera, kiểm tra kết nối (ping/test), trích xuất snapshot,
#       và truyền phát luồng video đã vẽ bounding box nhận diện thời gian thực (live streaming).
# ==============================================================================

from __future__ import annotations

import asyncio
import io
import logging
import threading
import time
import urllib.error
import urllib.request
from typing import Optional

import cv2
import httpx
import numpy as np
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from PIL import Image
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..config import settings
from ..db import SessionLocal, get_db
from ..inference.media import MjpegFrameBuffer, extract_mjpeg_boundary, normalize_rotation, orient_image_bytes
from ..inference.realtime_events import RealtimeEventTracker
from ..inference.video import model_file
from ..models import (
    Camera,
    ModelVersion,
    RealtimeEvent,
    RealtimeEvidence,
    RealtimeNotificationLog,
    RealtimeSession,
    User,
    ZaloCredential,
    new_id,
    utcnow,
)
from ..public_media import create_public_media_url
from ..security import current_user, decrypt_secret, require_user
from ..serializers import camera_data
from ..zalo import realtime_notification_text, send_alert
from .realtime import load_model, predict_frame, save_webcam_evidence
from .schemas import CameraCreateInput, CameraUpdateInput

router = APIRouter(prefix="/api/cameras", tags=["cameras"])
logger = logging.getLogger(__name__)

_camera_trackers: dict[str, RealtimeEventTracker] = {}
_trackers_lock = threading.Lock()


def get_camera_tracker(camera_id: str) -> RealtimeEventTracker:
    with _trackers_lock:
        if camera_id not in _camera_trackers:
            _camera_trackers[camera_id] = RealtimeEventTracker()
        return _camera_trackers[camera_id]


def find_camera_for_user(camera_id: str, user: User, db: Session) -> Camera:
    cid = camera_id.strip()
    camera = db.scalar(select(Camera).where(Camera.id == cid))
    if not camera:
        logger.warning("Camera %s không tồn tại trong database", cid)
        raise HTTPException(status.HTTP_404_NOT_FOUND, f"Không tìm thấy camera {cid}")
    roles = {r.role if hasattr(r, "role") else str(r) for r in user.roles}
    if camera.user_id != user.id and "admin_ops" not in roles:
        logger.warning("User %s không có quyền truy cập camera %s", user.username, cid)
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Không tìm thấy camera")
    return camera


def normalize_camera_urls(raw_url: str) -> tuple[str, str]:
    """Tự động chuẩn hóa URL nhập vào thành stream_url và snapshot_url."""
    url = raw_url.strip().rstrip("/")
    if url.endswith("/video"):
        stream_url = url
        snapshot_url = url[:-6] + "/shot.jpg"
    elif url.endswith("/shot.jpg"):
        snapshot_url = url
        stream_url = url[:-9] + "/video"
    else:
        stream_url = f"{url}/video"
        snapshot_url = f"{url}/shot.jpg"
    return stream_url, snapshot_url


@router.get("")
def list_cameras(user: User = Depends(require_user), db: Session = Depends(get_db)):
    """Lấy danh sách camera giám sát của người dùng."""
    items = db.scalars(
        select(Camera).where(Camera.user_id == user.id).order_by(Camera.created_at.desc())
    ).all()
    return [camera_data(item) for item in items]


@router.post("", status_code=status.HTTP_201_CREATED)
def create_camera(
    payload: CameraCreateInput,
    user: User = Depends(require_user),
    db: Session = Depends(get_db),
):
    """Tạo mới một camera giám sát."""
    stream_url, snapshot_url = normalize_camera_urls(payload.stream_url)
    if payload.snapshot_url:
        snapshot_url = payload.snapshot_url.strip()

    camera = Camera(
        user_id=user.id,
        name=payload.name,
        location=payload.location,
        stream_url=stream_url,
        snapshot_url=snapshot_url,
        enabled=payload.enabled,
        rotation=normalize_rotation(payload.rotation),
    )
    db.add(camera)
    db.commit()
    db.refresh(camera)
    return camera_data(camera)


@router.patch("/{camera_id}")
def update_camera(
    camera_id: str,
    payload: CameraUpdateInput,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    """Cập nhật thông tin camera giám sát."""
    camera = find_camera_for_user(camera_id, user, db)

    if payload.name is not None:
        camera.name = payload.name
    if payload.location is not None:
        camera.location = payload.location
    if payload.stream_url is not None:
        stream_url, snapshot_url = normalize_camera_urls(payload.stream_url)
        camera.stream_url = stream_url
        camera.snapshot_url = snapshot_url
    if payload.snapshot_url is not None:
        camera.snapshot_url = payload.snapshot_url
    if payload.enabled is not None:
        camera.enabled = payload.enabled
    if payload.rotation is not None:
        camera.rotation = normalize_rotation(payload.rotation)

    camera.updated_at = utcnow()
    db.commit()
    db.refresh(camera)
    logger.info("Đã cập nhật camera %s thành công", camera.id)
    return camera_data(camera)


@router.delete("/{camera_id}")
def delete_camera(
    camera_id: str,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    """Xóa camera giám sát."""
    camera = find_camera_for_user(camera_id, user, db)

    with _trackers_lock:
        _camera_trackers.pop(camera_id, None)

    db.delete(camera)
    db.commit()
    logger.info("Đã xóa camera %s thành công", camera_id)
    return {"ok": True, "id": camera_id, "message": "Đã xóa camera thành công"}


@router.post("/{camera_id}/test")
def test_camera_connection(
    camera_id: str,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    """Kiểm tra kết nối và độ trễ tới IP camera."""
    camera = find_camera_for_user(camera_id, user, db)

    target_url = camera.snapshot_url or f"{camera.stream_url.rstrip('/')}/shot.jpg"
    t0 = time.monotonic()
    try:
        req = urllib.request.Request(target_url, headers={"User-Agent": "FLARE-Safety-Engine/1.0"})
        with urllib.request.urlopen(req, timeout=3.0) as resp:
            data = resp.read()
        latency_ms = round((time.monotonic() - t0) * 1000)
        oriented = orient_image_bytes(data, rotation=getattr(camera, "rotation", 0))
        with Image.open(io.BytesIO(oriented)) as img:
            w, h = img.size
        return {
            "ok": True,
            "latency_ms": latency_ms,
            "resolution": f"{w}x{h}",
            "message": f"Kết nối camera thành công ({latency_ms} ms, {w}x{h})",
        }
    except Exception as exc:
        logger.warning("Kiểm tra kết nối camera %s thất bại: %s", camera_id, exc)
        return {
            "ok": False,
            "latency_ms": None,
            "error": f"Không thể kết nối tới camera: Vui lòng kiểm tra thiết bị camera hoặc điện thoại có đang hoạt động và kết nối cùng mạng LAN/Wi-Fi với máy chủ FLARE ({type(exc).__name__}).",
        }


@router.post("/{camera_id}/scan")
def scan_camera_frame(
    camera_id: str,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    """Quét 1 khung hình từ IP camera bằng mô hình YOLOv11 và kiểm tra cảnh báo PCCC."""
    camera = find_camera_for_user(camera_id, user, db)
    if not camera.enabled:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Camera đang ở trạng thái tắt")

    # 1. Lấy mô hình active
    model_version = db.scalar(select(ModelVersion).where(ModelVersion.status == "active"))
    if not model_version:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "Chưa có mô hình AI đang hoạt động")

    try:
        path = model_file(model_version)
        model = load_model(path)
    except Exception as exc:
        raise HTTPException(status.HTTP_500_INTERNAL_SERVER_ERROR, f"Không nạp được mô hình AI: {exc}")

    # 2. Tải khung hình mới nhất từ IP Camera và chuẩn hóa hướng (EXIF + rotation)
    target_url = camera.snapshot_url or f"{camera.stream_url.rstrip('/')}/shot.jpg"
    t_fetch = time.monotonic()
    try:
        req = urllib.request.Request(target_url, headers={"User-Agent": "FLARE-Safety-Engine/1.0"})
        with urllib.request.urlopen(req, timeout=2.5) as resp:
            raw_frame_bytes = resp.read()
        frame_bytes = orient_image_bytes(raw_frame_bytes, rotation=getattr(camera, "rotation", 0))
    except Exception as exc:
        raise HTTPException(
            status.HTTP_502_BAD_GATEWAY,
            f"Không đọc được khung hình từ {camera.name} ({target_url}): {type(exc).__name__}",
        )
    fetch_ms = round((time.monotonic() - t_fetch) * 1000)

    # 3. Chạy suy luận YOLOv11
    t_infer = time.monotonic()
    try:
        result = predict_frame(model, frame_bytes)
    except Exception as exc:
        raise HTTPException(status.HTTP_500_INTERNAL_SERVER_ERROR, f"Lỗi suy luận: {exc}")
    infer_ms = round((time.monotonic() - t_infer) * 1000)

    detections = result.get("detections", [])
    has_fire = any(d["class_id"] == 1 for d in detections)
    has_smoke = any(d["class_id"] == 0 for d in detections)

    # 4. Kiểm định tracker và gửi cảnh báo Zalo nếu đủ điều kiện
    tracker = get_camera_tracker(camera_id)
    confidences: dict[int, float] = {}
    for d in detections:
        cid = int(d["class_id"])
        confidences[cid] = max(confidences.get(cid, 0.0), float(d["confidence"]))

    now = time.monotonic()
    alert = tracker.update(confidences, now)
    zalo_delivered = False

    if alert:
        # Đảm bảo phiên camera (RealtimeSession) tồn tại để liên kết các sự kiện phát hiện
        cam_session = db.get(RealtimeSession, camera.id)
        if not cam_session:
            cam_session = RealtimeSession(
                id=camera.id,
                user_id=user.id,
                model_version_id=model_version.id,
                status="running",
            )
            db.add(cam_session)
            db.flush()

        evidence_rel = f"realtime/{camera.id}/{new_id()}.jpg"
        try:
            save_webcam_evidence(frame_bytes, detections, evidence_rel)
            evidence_saved = True
        except Exception as exc:
            logger.warning("Không lưu được ảnh minh chứng camera %s: %s", camera.id, exc)
            evidence_saved = False

        # Lưu sự kiện và ảnh bằng chứng vào cơ sở dữ liệu để Admin Ops xem trong Luồng cảnh báo
        primary_event_id: Optional[str] = None
        for class_id, state in tracker.classes.items():
            if not state.confirmed:
                continue
            event_id = new_id()
            if primary_event_id is None:
                primary_event_id = event_id
            cls_detections = [d for d in detections if d["class_id"] == class_id]
            norm_detections = [
                {
                    "class_id": class_id,
                    "confidence": d["confidence"],
                    "xyxy": [
                        d["xyxy"][0] / (result.get("width") or 1),
                        d["xyxy"][1] / (result.get("height") or 1),
                        d["xyxy"][2] / (result.get("width") or 1),
                        d["xyxy"][3] / (result.get("height") or 1),
                    ],
                }
                for d in cls_detections
            ]
            rt_event = RealtimeEvent(
                id=event_id,
                session_id=camera.id,
                class_id=class_id,
                start_ms=0,
                end_ms=0,
                peak_confidence=state.peak_confidence,
                detections=norm_detections,
            )
            db.add(rt_event)
            db.flush()

            if evidence_saved:
                rt_evidence = RealtimeEvidence(
                    id=new_id(),
                    event_id=event_id,
                    image_path=evidence_rel,
                    width=result.get("width", 1280),
                    height=result.get("height", 720),
                )
                db.add(rt_evidence)

        # Gửi thông báo qua Zalo nếu người dùng đã cấu hình Bot
        credential = db.get(ZaloCredential, user.id)
        if credential and credential.enabled and credential.verified_at:
            try:
                token = decrypt_secret(credential.token_ciphertext)
                chat_id = decrypt_secret(credential.chat_id_ciphertext)
                source_label = camera.name if camera.name.lower().startswith("camera") else f"Camera {camera.name}"
                message = realtime_notification_text(
                    alert.peak_confidences,
                    is_reminder=alert.is_reminder,
                    source_name=source_label,
                    location=camera.location,
                )
                image_url = create_public_media_url(evidence_rel) if evidence_saved else None
                send_alert(token, chat_id, message, image_url)
                zalo_delivered = True
                logger.info(
                    "Đã gửi cảnh báo Zalo từ camera %s (%s) tới user %s",
                    camera.name,
                    camera.id,
                    user.username,
                )
            except Exception as exc:
                logger.warning("Gửi Zalo cảnh báo camera %s thất bại: %s", camera.id, exc)

        # Ghi nhận trạng thái gửi thông báo cho sự kiện
        if primary_event_id:
            db.add(
                RealtimeNotificationLog(
                    id=new_id(),
                    event_id=primary_event_id,
                    channel="zalo",
                    recipient_user_id=user.id,
                    status="sent" if zalo_delivered else ("skipped" if not credential else "failed"),
                    sent_at=utcnow() if zalo_delivered else None,
                )
            )

        db.commit()

    return {
        "ok": True,
        "camera_id": camera.id,
        "camera_name": camera.name,
        "width": result.get("width"),
        "height": result.get("height"),
        "detections": detections,
        "has_fire": has_fire,
        "has_smoke": has_smoke,
        "alert_triggered": bool(alert),
        "zalo_delivered": zalo_delivered,
        "latency_ms": infer_ms,
        "fetch_ms": fetch_ms,
        "timestamp": utcnow().isoformat(),
    }


@router.get("/{camera_id}/stream")
async def proxy_camera_stream(
    camera_id: str,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    """Proxy luồng video MJPEG từ IP camera về trình duyệt (giúp tránh chặn CORS/Mixed-content)."""
    camera = find_camera_for_user(camera_id, user, db)
    # Admin vận hành không xem live trực tiếp của user nhằm bảo vệ quyền riêng tư cá nhân
    if camera.user_id != user.id:
        raise HTTPException(
            status.HTTP_403_FORBIDDEN,
            "Quản trị viên không được phép xem trực tiếp luồng camera của người dùng để bảo vệ quyền riêng tư",
        )

    rotation = normalize_rotation(getattr(camera, "rotation", 0))

    async def stream_generator():
        client = httpx.AsyncClient(timeout=None)
        try:
            async with client.stream("GET", camera.stream_url) as response:
                if rotation == 0:
                    async for chunk in response.aiter_bytes(chunk_size=16384):
                        yield chunk
                    return

                boundary = extract_mjpeg_boundary(response.headers.get("content-type"))
                frame_buffer = MjpegFrameBuffer(boundary=boundary)
                async for chunk in response.aiter_bytes(chunk_size=16384):
                    for raw_jpeg in frame_buffer.feed(chunk):
                        try:
                            oriented = orient_image_bytes(raw_jpeg, rotation=rotation, quality=82)
                        except Exception:
                            continue
                        header = (
                            f"--jpgboundary\r\n"
                            f"Content-Type: image/jpeg\r\n"
                            f"Content-Length: {len(oriented)}\r\n\r\n"
                        ).encode("ascii")
                        yield header + oriented + b"\r\n"
        except Exception as exc:
            logger.warning("Ngắt luồng proxy camera %s: %s", camera_id, exc)
        finally:
            await client.aclose()

    return StreamingResponse(
        stream_generator(),
        media_type="multipart/x-mixed-replace; boundary=--jpgboundary",
    )

