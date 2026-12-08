from backend.app.api.cameras import normalize_camera_urls
from backend.app.models import Camera
from backend.app.serializers import camera_data


def test_normalize_camera_urls():
    s, snap = normalize_camera_urls("http://192.168.1.6:8080")
    assert s == "http://192.168.1.6:8080/video"
    assert snap == "http://192.168.1.6:8080/shot.jpg"

    s2, snap2 = normalize_camera_urls("http://192.168.1.6:8080/video")
    assert s2 == "http://192.168.1.6:8080/video"
    assert snap2 == "http://192.168.1.6:8080/shot.jpg"

    s3, snap3 = normalize_camera_urls("http://192.168.1.6:8080/shot.jpg")
    assert s3 == "http://192.168.1.6:8080/video"
    assert snap3 == "http://192.168.1.6:8080/shot.jpg"


def test_camera_model_and_serializer():
    cam = Camera(
        id="cam123",
        user_id="user123",
        name="Phòng khách",
        location="Tầng 1",
        stream_url="http://192.168.1.6:8080/video",
        snapshot_url="http://192.168.1.6:8080/shot.jpg",
        enabled=True,
        rotation=90,
    )
    data = camera_data(cam)
    assert data["id"] == "cam123"
    assert data["name"] == "Phòng khách"
    assert data["location"] == "Tầng 1"
    assert data["stream_url"] == "http://192.168.1.6:8080/video"
    assert data["enabled"] is True
    assert data["rotation"] == 90


def test_orient_image_bytes_rotation_and_exif():
    import io
    from PIL import Image
    from backend.app.inference.media import orient_image_bytes

    src = Image.new("RGB", (160, 80), color=(220, 40, 20))
    buf = io.BytesIO()
    src.save(buf, format="JPEG")
    raw = buf.getvalue()

    rot90 = orient_image_bytes(raw, rotation=90)
    with Image.open(io.BytesIO(rot90)) as im90:
        assert im90.size == (80, 160)

    rot270 = orient_image_bytes(raw, rotation=270)
    with Image.open(io.BytesIO(rot270)) as im270:
        assert im270.size == (80, 160)

    # EXIF orientation=6 (Rotate 90 CW) should auto-transpose even with rotation=0
    exif = Image.Exif()
    exif[274] = 6
    exif_buf = io.BytesIO()
    src.save(exif_buf, format="JPEG", exif=exif.tobytes())
    oriented = orient_image_bytes(exif_buf.getvalue(), rotation=0)
    with Image.open(io.BytesIO(oriented)) as im_exif:
        assert im_exif.size == (80, 160)


def test_draw_evidence_boxes_vietnamese_and_fallback(monkeypatch):
    import io
    from PIL import Image
    from backend.app.inference import media

    img = Image.new("RGB", (640, 480), color=(15, 15, 15))
    buf = io.BytesIO()
    img.save(buf, format="JPEG")
    raw = buf.getvalue()
    detections = [
        {"class_id": 1, "confidence": 0.42, "xyxy": [100.0, 120.0, 220.0, 260.0]},
        {"class_id": 0, "confidence": 0.85, "xyxy": [300.0, 40.0, 480.0, 200.0]},
    ]

    # Font Unicode path (system font on Windows or DejaVu in Docker)
    rendered = media.draw_evidence_boxes(raw, detections)
    with Image.open(io.BytesIO(rendered)) as out_im:
        assert out_im.size == (640, 480)

    # Safe ASCII fallback when no TTF font exists
    monkeypatch.setattr(media, "_find_vietnamese_font_path", lambda: None)
    rendered_fallback = media.draw_evidence_boxes(raw, detections)
    with Image.open(io.BytesIO(rendered_fallback)) as out_fb:
        assert out_fb.size == (640, 480)


def test_mjpeg_frame_buffer_splitting():
    import io
    from PIL import Image
    from backend.app.inference.media import MjpegFrameBuffer, extract_mjpeg_boundary

    boundary = extract_mjpeg_boundary("multipart/x-mixed-replace; boundary=--jpgboundary")
    assert boundary == b"--jpgboundary"

    buf1 = io.BytesIO()
    Image.new("RGB", (32, 24), color=(255, 0, 0)).save(buf1, format="JPEG")
    buf2 = io.BytesIO()
    Image.new("RGB", (32, 24), color=(0, 0, 255)).save(buf2, format="JPEG")

    stream = (
        b"--jpgboundary\r\nContent-Type: image/jpeg\r\n\r\n"
        + buf1.getvalue()
        + b"\r\n--jpgboundary\r\nContent-Type: image/jpeg\r\n\r\n"
        + buf2.getvalue()
        + b"\r\n--jpgboundary\r\n"
    )
    parser = MjpegFrameBuffer(boundary=boundary)
    extracted = []
    for i in range(0, len(stream), 97):
        extracted.extend(parser.feed(stream[i : i + 97]))
    assert len(extracted) == 2
    assert extracted[0] == buf1.getvalue()
    assert extracted[1] == buf2.getvalue()


def test_delete_camera_response():
    from backend.app.api.cameras import delete_camera
    from unittest.mock import MagicMock
    mock_db = MagicMock()
    mock_user = MagicMock()
    mock_user.id = "u1"
    mock_user.roles = ["user"]
    mock_cam = MagicMock()
    mock_cam.id = "c1"
    mock_cam.user_id = "u1"
    mock_db.scalar.return_value = mock_cam
    mock_db.get.return_value = mock_cam

    res = delete_camera("c1", user=mock_user, db=mock_db)
    assert res["ok"] is True
    assert res["id"] == "c1"

