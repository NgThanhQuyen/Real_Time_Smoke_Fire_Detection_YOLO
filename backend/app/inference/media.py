from __future__ import annotations

import io
from functools import lru_cache
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageOps

VALID_ROTATIONS = (0, 90, 180, 270)

_FONT_CANDIDATES = (
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
    "/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf",
    "/usr/share/fonts/truetype/freefont/FreeSansBold.ttf",
    "C:/Windows/Fonts/arialbd.ttf",
    "C:/Windows/Fonts/segoeuib.ttf",
    "C:/Windows/Fonts/segoeui.ttf",
    "C:/Windows/Fonts/tahomabd.ttf",
    "C:/Windows/Fonts/tahoma.ttf",
)

_UNICODE_LABELS = {0: "KHÓI", 1: "LỬA"}
_ASCII_LABELS = {0: "KHOI", 1: "LUA"}
_BOX_RGB = {0: (0, 150, 255), 1: (235, 45, 45)}


def normalize_rotation(rotation: int | None) -> int:
    """Chuẩn hóa góc xoay hợp lệ (0, 90, 180, 270 độ theo chiều kim đồng hồ)."""
    if rotation is None:
        return 0
    normalized = int(rotation) % 360
    return normalized if normalized in VALID_ROTATIONS else 0


@lru_cache(maxsize=8)
def _find_vietnamese_font_path() -> str | None:
    for candidate in _FONT_CANDIDATES:
        if not Path(candidate).is_file():
            continue
        try:
            font = ImageFont.truetype(candidate, 20)
            # Kiểm tra font có thực sự hỗ trợ ký tự tiếng Việt 'Ử' và 'Ó' (khác ký tự lỗi '?')
            mask_u_hook = bytes(font.getmask("Ử"))
            mask_q = bytes(font.getmask("?"))
            mask_missing = bytes(font.getmask("\uffff"))
            if mask_u_hook and mask_u_hook != mask_q and mask_u_hook != mask_missing:
                return candidate
        except Exception:
            continue
    return None


def _apply_rotation_pil(image: Image.Image, rotation: int) -> Image.Image:
    angle = normalize_rotation(rotation)
    if angle == 90:
        return image.transpose(Image.Transpose.ROTATE_270)
    if angle == 180:
        return image.transpose(Image.Transpose.ROTATE_180)
    if angle == 270:
        return image.transpose(Image.Transpose.ROTATE_90)
    return image


def orient_image_bytes(payload: bytes, rotation: int = 0, quality: int = 88) -> bytes:
    """Tự động sửa hướng EXIF và xoay ảnh theo góc người dùng cấu hình (0/90/180/270 độ)."""
    angle = normalize_rotation(rotation)
    with Image.open(io.BytesIO(payload)) as image:
        exif_orientation = 1
        try:
            exif_orientation = int(image.getexif().get(274, 1))
        except Exception:
            exif_orientation = 1

        if angle == 0 and exif_orientation in (0, 1):
            return payload

        transposed = ImageOps.exif_transpose(image)
        rotated = _apply_rotation_pil(transposed, angle)
        if rotated.mode not in ("RGB", "L"):
            rotated = rotated.convert("RGB")
        elif rotated.mode == "L":
            rotated = rotated.convert("RGB")

        out = io.BytesIO()
        rotated.save(out, format="JPEG", quality=quality)
        return out.getvalue()


def raw_evidence_relative_path(evidence_rel: str) -> str:
    """Trả về đường dẫn tương đối của khung hình sạch (_raw) đi kèm ảnh minh chứng."""
    path = Path(evidence_rel)
    suffix = path.suffix or ".jpg"
    return path.with_name(f"{path.stem}_raw{suffix}").as_posix()


def encode_clean_jpeg(payload: bytes, quality: int = 92) -> bytes:
    """Chuẩn hóa EXIF và mã hóa khung hình sạch dạng JPEG (không vẽ bounding box)."""
    with Image.open(io.BytesIO(payload)) as image:
        transposed = ImageOps.exif_transpose(image)
        if transposed.mode != "RGB":
            transposed = transposed.convert("RGB")
        out = io.BytesIO()
        transposed.save(out, format="JPEG", quality=quality)
        return out.getvalue()


def draw_evidence_boxes(payload: bytes, detections: list[dict], quality: int = 90) -> bytes:
    """Vẽ bounding box và nhãn tiếng Việt có dấu sắc nét (LỬA / KHÓI) lên ảnh minh chứng."""
    frame = cv2.imdecode(np.frombuffer(payload, dtype=np.uint8), cv2.IMREAD_COLOR)
    if frame is None:
        raise ValueError("Không giải mã được khung hình để vẽ ảnh minh chứng")

    height, width = frame.shape[:2]
    scale = max(0.55, min(width / 900, 1.35))
    font_path = _find_vietnamese_font_path()

    if font_path is not None:
        rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        pil_img = Image.fromarray(rgb)
        draw = ImageDraw.Draw(pil_img)
        font_size = max(14, round(18 * scale))
        font = ImageFont.truetype(font_path, font_size)
        stroke_w = max(2, round(2.5 * scale))

        for detection in detections:
            x1, y1, x2, y2 = [round(value) for value in detection["xyxy"]]
            class_id = int(detection["class_id"])
            label = f"{_UNICODE_LABELS.get(class_id, 'KHÓI')} {float(detection['confidence']):.0%}"
            color = _BOX_RGB.get(class_id, (0, 150, 255))

            draw.rectangle([x1, y1, x2, y2], outline=color, width=stroke_w)
            bbox = draw.textbbox((0, 0), label, font=font)
            text_w = max(1, bbox[2] - bbox[0])
            text_h = max(1, bbox[3] - bbox[1])
            pad_x = max(5, round(6 * scale))
            pad_y = max(3, round(4 * scale))
            badge_w = text_w + pad_x * 2
            badge_h = text_h + pad_y * 2

            badge_x1 = max(0, min(x1, width - badge_w))
            badge_y1 = y1 - badge_h - 2
            if badge_y1 < 0:
                badge_y1 = min(max(0, y1 + 2), max(0, height - badge_h))
            badge_x2 = min(width, badge_x1 + badge_w)
            badge_y2 = min(height, badge_y1 + badge_h)

            draw.rectangle([badge_x1, badge_y1, badge_x2, badge_y2], fill=color)
            draw.text(
                (badge_x1 + pad_x - bbox[0], badge_y1 + pad_y - bbox[1]),
                label,
                font=font,
                fill=(255, 255, 255),
            )

        out = io.BytesIO()
        pil_img.save(out, format="JPEG", quality=quality)
        return out.getvalue()

    # Fallback ASCII an toàn tuyệt đối (không bao giờ in ra ???) nếu hệ thống thiếu font TrueType
    for detection in detections:
        x1, y1, x2, y2 = [round(value) for value in detection["xyxy"]]
        class_id = int(detection["class_id"])
        label = f"{_ASCII_LABELS.get(class_id, 'KHOI')} {float(detection['confidence']):.0%}"
        r, g, b = _BOX_RGB.get(class_id, (0, 150, 255))
        bgr = (b, g, r)
        cv2.rectangle(frame, (x1, y1), (x2, y2), bgr, max(2, round(2 * scale)))
        (text_w, text_h), baseline = cv2.getTextSize(
            label, cv2.FONT_HERSHEY_SIMPLEX, 0.55 * scale, max(1, round(2 * scale))
        )
        text_top = max(0, y1 - text_h - baseline - 6)
        cv2.rectangle(frame, (x1, text_top), (x1 + text_w + 8, y1), bgr, -1)
        cv2.putText(
            frame,
            label,
            (x1 + 4, max(text_h, y1 - baseline - 3)),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.55 * scale,
            (255, 255, 255),
            max(1, round(2 * scale)),
            cv2.LINE_AA,
        )
    ok, encoded = cv2.imencode(".jpg", frame, [cv2.IMWRITE_JPEG_QUALITY, quality])
    if not ok:
        raise ValueError("Không mã hóa được ảnh minh chứng JPEG")
    return encoded.tobytes()


def extract_mjpeg_boundary(content_type: str | None) -> bytes | None:
    """Trích xuất chuỗi boundary từ header Content-Type của luồng MJPEG."""
    if not content_type:
        return None
    for part in content_type.split(";"):
        part = part.strip()
        if part.lower().startswith("boundary="):
            raw = part.split("=", 1)[1].strip().strip('"')
            if raw:
                return raw.encode("latin-1", errors="ignore")
    return None


class MjpegFrameBuffer:
    """Tách các khung JPEG hoàn chỉnh từ luồng MJPEG bất kỳ boundary nào."""

    def __init__(self, boundary: bytes | None = None, max_buffer_bytes: int = 4_000_000):
        self.buffer = bytearray()
        if boundary and not boundary.startswith(b"--"):
            self.boundary = b"--" + boundary
        else:
            self.boundary = boundary
        self.max_buffer_bytes = max_buffer_bytes

    def feed(self, chunk: bytes) -> list[bytes]:
        frames: list[bytes] = []
        if not chunk:
            return frames
        self.buffer.extend(chunk)

        while True:
            soi = self.buffer.find(b"\xff\xd8")
            if soi == -1:
                if len(self.buffer) > 4096:
                    del self.buffer[:-64]
                break
            if soi > 0:
                del self.buffer[:soi]

            boundary_pos = -1
            if self.boundary:
                boundary_pos = self.buffer.find(self.boundary, 2)

            if boundary_pos != -1:
                eoi = self.buffer.rfind(b"\xff\xd9", 2, boundary_pos)
                if eoi != -1:
                    frames.append(bytes(self.buffer[: eoi + 2]))
                    del self.buffer[:boundary_pos]
                    continue
                del self.buffer[:boundary_pos]
                continue

            # Không có boundary rõ ràng: ưu tiên cắt tại EOI đi kèm ranh giới multipart hoặc khung tiếp theo
            next_soi = self.buffer.find(b"\xff\xd8\xff", 2)
            if next_soi != -1:
                eoi = self.buffer.rfind(b"\xff\xd9", 2, next_soi)
                if eoi != -1:
                    frames.append(bytes(self.buffer[: eoi + 2]))
                    del self.buffer[:next_soi]
                    continue

            eoi_sep = self.buffer.find(b"\xff\xd9\r\n--", 2)
            if eoi_sep == -1:
                eoi_sep = self.buffer.find(b"\xff\xd9\n--", 2)
            if eoi_sep != -1:
                frames.append(bytes(self.buffer[: eoi_sep + 2]))
                del self.buffer[: eoi_sep + 2]
                continue

            if len(self.buffer) > self.max_buffer_bytes:
                last_eoi = self.buffer.rfind(b"\xff\xd9", 2)
                if last_eoi != -1:
                    frames.append(bytes(self.buffer[: last_eoi + 2]))
                    del self.buffer[: last_eoi + 2]
                else:
                    del self.buffer[:-64]
            break

        return frames

