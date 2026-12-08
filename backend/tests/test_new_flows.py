from datetime import date, datetime, timezone
from pathlib import Path

from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event, func, select
from sqlalchemy.orm import Session, sessionmaker

from backend.app.api import user as user_api
from backend.app.api.admin import admin_job_detail, list_events
from backend.app.db import Base, get_db
from backend.app.inference.video import output_size
from backend.app.main import app
from backend.app.models import (
    AlertEvent,
    Feedback,
    ModelVersion,
    NotificationLog,
    User,
    UserProfile,
    UserRole,
    VideoJob,
)
from backend.app.security import hash_password
from backend.app.zalo import notification_text


def test_video_size_and_zalo_time_do_not_require_windows_tzdata():
    assert output_size(2160, 3840) == (720, 1280)
    assert output_size(1920, 1080) == (1280, 720)
    job = VideoJob(original_name="clip.mp4", source_path="uploads/clip.mp4", duration_ms=1000, source_fps=10, total_frames=10)
    event_item = AlertEvent(class_id=1, start_ms=500, end_ms=900, peak_confidence=0.8)
    assert "Việt Nam" in notification_text(event_item, job)


def test_registration_confirmation_and_cascading_user_deletion(tmp_path: Path, monkeypatch):
    engine = create_engine(f"sqlite:///{(tmp_path / 'test.sqlite').as_posix()}", connect_args={"check_same_thread": False})

    @event.listens_for(engine, "connect")
    def foreign_keys(connection, _record):
        connection.execute("PRAGMA foreign_keys=ON")

    Base.metadata.create_all(engine)
    session_factory = sessionmaker(bind=engine, expire_on_commit=False)

    def test_db():
        with session_factory() as db:
            yield db

    monkeypatch.setattr(user_api, "runtime_file", lambda relative: tmp_path / relative)
    monkeypatch.setattr(user_api, "RUNTIME", tmp_path)
    app.dependency_overrides[get_db] = test_db
    try:
        with Session(engine) as db:
            model = ModelVersion(name="test", artifact_path="unused", sha256="x" * 64, class_map={"0": "khoi", "1": "lua"}, status="active")
            user = User(username="owner", password_hash=hash_password("password-123"))
            db.add_all([model, user])
            db.flush()
            db.add_all([UserProfile(user_id=user.id), UserRole(user_id=user.id, role="user")])
            job = VideoJob(user_id=user.id, model_version_id=model.id, original_name="clip.mp4", source_path="uploads/clip.mp4", output_path="rendered/clip.mp4", duration_ms=1000, source_fps=10, total_frames=10, status="completed")
            db.add(job)
            db.flush()
            alert = AlertEvent(job_id=job.id, class_id=1, start_ms=0, end_ms=900, peak_confidence=0.8, contact_snapshot={})
            report = Feedback(job_id=job.id, user_id=user.id, video_time_ms=0, image_path="feedback/report.jpg", type="false_negative")
            extra_report = Feedback(job_id=job.id, user_id=user.id, video_time_ms=500, image_path="feedback/extra.jpg", type="false_negative")
            db.add_all([alert, report, extra_report])
            db.flush()
            db.add(NotificationLog(event_id=alert.id, recipient_user_id=user.id, status="pending"))
            db.commit()
            job_id = job.id
            extra_report_id = extra_report.id
        for relative in ("uploads/clip.mp4", "rendered/clip.mp4", "feedback/report.jpg", "feedback/extra.jpg"):
            path = tmp_path / relative
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(b"data")
        client = TestClient(app)
        mismatch = client.post("/api/auth/register", json={"username": "newuser", "password": "password-123", "password_confirm": "different-123"})
        assert mismatch.status_code == 422
        assert client.post("/api/auth/login", json={"username": "owner", "password": "password-123"}).status_code == 200
        assert client.delete(f"/api/feedback/{extra_report_id}").status_code == 200
        assert not (tmp_path / "feedback/extra.jpg").exists()
        assert client.delete(f"/api/videos/{job_id}").status_code == 200
        assert client.get(f"/api/videos/{job_id}").status_code == 404
        with Session(engine) as db:
            assert db.scalar(select(func.count()).select_from(Feedback)) == 0
            assert db.scalar(select(func.count()).select_from(AlertEvent)) == 0
            assert db.scalar(select(func.count()).select_from(NotificationLog)) == 0
        assert not (tmp_path / "uploads/clip.mp4").exists()
        assert not (tmp_path / "feedback/report.jpg").exists()
    finally:
        app.dependency_overrides.clear()
        engine.dispose()


def test_admin_event_date_filter_uses_vietnam_day(tmp_path: Path):
    engine = create_engine(f"sqlite:///{(tmp_path / 'dates.sqlite').as_posix()}")
    Base.metadata.create_all(engine)
    try:
        with Session(engine) as db:
            model = ModelVersion(name="test", artifact_path="unused", sha256="x" * 64, class_map={"0": "khoi", "1": "lua"}, status="active")
            admin = User(username="ops", password_hash="unused")
            owner = User(username="owner", password_hash="unused")
            db.add_all([model, admin, owner])
            db.flush()
            db.add_all([UserProfile(user_id=owner.id), UserRole(user_id=admin.id, role="admin_ops")])
            job = VideoJob(user_id=owner.id, model_version_id=model.id, original_name="clip.mp4", source_path="uploads/clip.mp4", duration_ms=1000, source_fps=10, total_frames=10, status="completed")
            db.add(job)
            db.flush()
            db.add_all([
                AlertEvent(job_id=job.id, class_id=1, start_ms=0, end_ms=100, peak_confidence=0.8, contact_snapshot={}, created_at=datetime(2026, 10, 15, 16, 59, tzinfo=timezone.utc)),
                AlertEvent(job_id=job.id, class_id=1, start_ms=200, end_ms=300, peak_confidence=0.8, contact_snapshot={}, created_at=datetime(2026, 10, 15, 17, 1, tzinfo=timezone.utc)),
            ])
            db.commit()
            filtered = list_events(date_from=date(2026, 10, 16), date_to=date(2026, 10, 16), _actor=admin, db=db)
            assert len(filtered) == 1
            assert filtered[0]["start_ms"] == 200
            detail = admin_job_detail(job.id, _actor=admin, db=db)
            assert detail["original_name"] == "clip.mp4"
            assert len(detail["events"]) == 2
    finally:
        engine.dispose()


def test_admin_ops_can_report_event_feedback_for_camera_and_video(tmp_path: Path, monkeypatch):
    from backend.app.api import admin as admin_api
    from backend.app.models import Camera, EventEvidence, RealtimeEvent, RealtimeEvidence, RealtimeSession

    engine = create_engine(f"sqlite:///{(tmp_path / 'ops_fb.sqlite').as_posix()}")

    @event.listens_for(engine, "connect")
    def foreign_keys(connection, _record):
        connection.execute("PRAGMA foreign_keys=ON")

    Base.metadata.create_all(engine)
    session_factory = sessionmaker(bind=engine, expire_on_commit=False)

    def test_db():
        with session_factory() as db:
            yield db

    monkeypatch.setattr(admin_api, "runtime_file", lambda relative: tmp_path / relative)
    app.dependency_overrides[get_db] = test_db
    try:
        with Session(engine) as db:
            model = ModelVersion(name="test", artifact_path="unused", sha256="x" * 64, class_map={"0": "khoi", "1": "lua"}, status="active")
            owner = User(username="owner", password_hash=hash_password("password-123"))
            ops = User(username="ops_admin", password_hash=hash_password("password-123"))
            m_admin = User(username="model_admin", password_hash=hash_password("password-123"))
            db.add_all([model, owner, ops, m_admin])
            db.flush()
            db.add_all([
                UserProfile(user_id=owner.id),
                UserRole(user_id=owner.id, role="user"),
                UserRole(user_id=ops.id, role="admin_ops"),
                UserRole(user_id=m_admin.id, role="admin_model"),
            ])
            cam = Camera(user_id=owner.id, name="Phòng khách", location="Tầng 1", stream_url="http://127.0.0.1:8080/video")
            db.add(cam)
            db.flush()
            rt_session = RealtimeSession(id=cam.id, user_id=owner.id, model_version_id=model.id, status="running")
            db.add(rt_session)
            db.flush()
            rt_event = RealtimeEvent(
                id="rtevt1",
                session_id=rt_session.id,
                class_id=0,
                start_ms=0,
                end_ms=0,
                peak_confidence=0.87,
                detections=[{"class_id": 0, "confidence": 0.87, "xyxy": [0.1, 0.1, 0.4, 0.5]}],
            )
            db.add(rt_event)
            db.flush()
            db.add(RealtimeEvidence(event_id=rt_event.id, image_path=f"realtime/{cam.id}/ev.jpg", width=640, height=480))

            job = VideoJob(user_id=owner.id, model_version_id=model.id, original_name="clip.mp4", source_path="uploads/clip.mp4", duration_ms=1000, source_fps=10, total_frames=10, status="completed")
            db.add(job)
            db.flush()
            vid_event = AlertEvent(id="vevt1", job_id=job.id, class_id=1, start_ms=100, end_ms=500, peak_confidence=0.91, contact_snapshot={})
            db.add(vid_event)
            db.flush()
            db.add(EventEvidence(event_id=vid_event.id, frame_index=1, video_time_ms=100, image_path="evidence/vevt1.jpg"))
            db.commit()
            cam_id = cam.id
            job_id = job.id

        for rel in (f"realtime/{cam_id}/ev.jpg", "evidence/vevt1.jpg"):
            p = tmp_path / rel
            p.parent.mkdir(parents=True, exist_ok=True)
            p.write_bytes(b"fakejpeg")

        client = TestClient(app)
        # User cannot call admin_ops feedback endpoint
        assert client.post("/api/auth/login", json={"username": "owner", "password": "password-123"}).status_code == 200
        assert client.post("/api/admin/realtime-events/rtevt1/feedback", json={"type": "false_positive"}).status_code == 403

        # admin_ops can report both camera/realtime event and video event
        assert client.post("/api/auth/login", json={"username": "ops_admin", "password": "password-123"}).status_code == 200
        res_rt = client.post(
            "/api/admin/realtime-events/rtevt1/feedback",
            json={"type": "false_positive", "comment": "Nhầm bàn tay thành khói"},
        )
        assert res_rt.status_code == 201
        fb_rt = res_rt.json()
        assert fb_rt["realtime_event_id"] == "rtevt1"
        assert (tmp_path / f"feedback/{fb_rt['id']}.jpg").is_file()

        # Duplicate pending feedback of same type returns 409
        dup_rt = client.post("/api/admin/realtime-events/rtevt1/feedback", json={"type": "false_positive"})
        assert dup_rt.status_code == 409

        # Video event feedback fallback to EventEvidence when source file is absent
        res_vid = client.post(
            "/api/admin/events/vevt1/feedback",
            json={"type": "wrong_class", "expected_class": 0, "comment": "Là khói không phải lửa"},
        )
        assert res_vid.status_code == 201
        fb_vid = res_vid.json()
        assert fb_vid["job_id"] == job_id
        assert (tmp_path / f"feedback/{fb_vid['id']}.jpg").is_file()

        # list_events shows reported_feedback_status = pending
        ev_list = client.get("/api/admin/events").json()
        by_id = {row["id"]: row for row in ev_list}
        assert by_id["rtevt1"]["reported_feedback_status"] == "pending"
        assert by_id["vevt1"]["reported_feedback_status"] == "pending"

        # admin_model sees camera feedback properly labeled in queue
        assert client.post("/api/auth/login", json={"username": "model_admin", "password": "password-123"}).status_code == 200
        q_items = client.get("/api/model-admin/feedback?state=pending").json()
        cam_fb = next(item for item in q_items if item["id"] == fb_rt["id"])
        assert cam_fb["source_type"] == "camera"
        assert cam_fb["video_name"] == "Camera · Phòng khách"
    finally:
        app.dependency_overrides.clear()
        engine.dispose()


def test_realtime_event_feedback_uses_clean_raw_image_and_cleans_up_on_delete(tmp_path: Path, monkeypatch):
    import io
    from PIL import Image
    from backend.app.api import admin as admin_api
    from backend.app.api import realtime as realtime_api
    from backend.app.inference.media import raw_evidence_relative_path
    from backend.app.models import RealtimeEvent, RealtimeEvidence, RealtimeSession

    monkeypatch.setattr(realtime_api, "runtime_file", lambda relative: tmp_path / relative)
    monkeypatch.setattr(user_api, "runtime_file", lambda relative: tmp_path / relative)
    monkeypatch.setattr(admin_api, "runtime_file", lambda relative: tmp_path / relative)

    # Tạo ảnh nền xám đồng nhất 160x120 để kiểm chứng bản gốc sạch vs bản có vẽ box KHÓI
    buf = io.BytesIO()
    Image.new("RGB", (160, 120), color=(128, 128, 128)).save(buf, format="JPEG", quality=95)
    clean_payload = buf.getvalue()
    det = [{"class_id": 0, "confidence": 0.85, "xyxy": [20, 20, 120, 100]}]

    rel_boxed = realtime_api.save_webcam_evidence(clean_payload, det, "realtime/sess1/ev1.jpg")
    rel_raw = raw_evidence_relative_path(rel_boxed)
    boxed_path = tmp_path / rel_boxed
    raw_path = tmp_path / rel_raw
    assert boxed_path.is_file()
    assert raw_path.is_file()

    # Bản lưu hiển thị/Zalo phải có pixel box màu xanh dương tại cạnh box; bản _raw phải giữ nguyên nền xám
    with Image.open(boxed_path) as im_boxed, Image.open(raw_path) as im_raw:
        r_b, _g_b, b_b = im_boxed.getpixel((20, 50))
        r_r, g_r, b_r = im_raw.getpixel((20, 50))
        assert b_b - r_b > 80
        assert max(abs(r_r - 128), abs(g_r - 128), abs(b_r - 128)) < 10

    # Đường dẫn tạm của Zalo không sinh thừa file _raw
    temp_rel = realtime_api.save_webcam_evidence(clean_payload, det)
    assert (tmp_path / temp_rel).is_file()
    assert not (tmp_path / raw_evidence_relative_path(temp_rel)).exists()

    engine = create_engine(f"sqlite:///{(tmp_path / 'raw_fb.sqlite').as_posix()}")

    @event.listens_for(engine, "connect")
    def foreign_keys(connection, _record):
        connection.execute("PRAGMA foreign_keys=ON")

    Base.metadata.create_all(engine)
    session_factory = sessionmaker(bind=engine, expire_on_commit=False)

    def test_db():
        with session_factory() as db:
            yield db

    app.dependency_overrides[get_db] = test_db
    try:
        with Session(engine) as db:
            model = ModelVersion(name="test", artifact_path="unused", sha256="x" * 64, class_map={"0": "khoi", "1": "lua"}, status="active")
            owner = User(username="owner", password_hash=hash_password("password-123"))
            ops = User(username="ops_admin", password_hash=hash_password("password-123"))
            db.add_all([model, owner, ops])
            db.flush()
            db.add_all([
                UserProfile(user_id=owner.id),
                UserRole(user_id=owner.id, role="user"),
                UserRole(user_id=ops.id, role="admin_ops"),
            ])
            rt_session = RealtimeSession(id="sess1", user_id=owner.id, model_version_id=model.id, status="ended")
            db.add(rt_session)
            db.flush()
            rt_event = RealtimeEvent(
                id="ev1",
                session_id="sess1",
                class_id=0,
                start_ms=0,
                end_ms=500,
                peak_confidence=0.85,
                detections=[{"class_id": 0, "confidence": 0.85, "xyxy": [20 / 160, 20 / 120, 120 / 160, 100 / 120]}],
            )
            db.add(rt_event)
            db.flush()
            db.add(RealtimeEvidence(event_id="ev1", image_path=rel_boxed, width=160, height=120))
            db.commit()

        raw_bytes = raw_path.read_bytes()
        boxed_bytes = boxed_path.read_bytes()
        assert raw_bytes != boxed_bytes

        client = TestClient(app)

        # Cả user lẫn admin_ops khi báo cáo sự kiện realtime đều sao chép ảnh sạch (_raw), không dính box cũ
        assert client.post("/api/auth/login", json={"username": "owner", "password": "password-123"}).status_code == 200
        res_user = client.post("/api/realtime-events/ev1/feedback", json={"type": "false_positive", "comment": "Ảnh user sạch"})
        assert res_user.status_code == 201
        assert (tmp_path / f"feedback/{res_user.json()['id']}.jpg").read_bytes() == raw_bytes

        assert client.post("/api/auth/login", json={"username": "ops_admin", "password": "password-123"}).status_code == 200
        res_ops = client.post(
            "/api/admin/realtime-events/ev1/feedback",
            json={"type": "wrong_class", "expected_class": 1, "comment": "Ảnh admin sạch"},
        )
        assert res_ops.status_code == 201
        assert (tmp_path / f"feedback/{res_ops.json()['id']}.jpg").read_bytes() == raw_bytes

        # Khi xóa phiên realtime, cả ảnh minh chứng có box lẫn bản _raw đều được dọn sạch
        assert client.post("/api/auth/login", json={"username": "owner", "password": "password-123"}).status_code == 200
        res_del = client.delete("/api/realtime-sessions/sess1")
        assert res_del.status_code == 200
        assert not boxed_path.exists()
        assert not raw_path.exists()
    finally:
        app.dependency_overrides.clear()
        engine.dispose()



