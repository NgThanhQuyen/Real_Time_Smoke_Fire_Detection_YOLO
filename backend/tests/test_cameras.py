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
    )
    data = camera_data(cam)
    assert data["id"] == "cam123"
    assert data["name"] == "Phòng khách"
    assert data["location"] == "Tầng 1"
    assert data["stream_url"] == "http://192.168.1.6:8080/video"
    assert data["enabled"] is True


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

