# ==============================================================================
# HỆ THỐNG PHÁT HIỆN KHÓI & LỬA THỜI GIAN THỰC (FLARE - REAL-TIME SMOKE & FIRE)
# File: backend/app/bootstrap.py
# Mô tả: Tự động khởi tạo và nâng cấp lược đồ CSDL (Database Schema Migrations):
#       - Tạo toàn bộ 21 bảng quan hệ trong CSDL SQLite.
#       - Di chuyển và chuẩn hóa cấu trúc dữ liệu Feedback (Active Learning).
#       - Làm sạch bảng dư thừa (DROP TABLE telegram_credentials).
#       - Khôi phục trạng thái các tác vụ video và webcam bị gián đoạn khi restart server.
#       - Tự động nạp checkpoint mô hình ban đầu (initial model) nếu CSDL mới tạo.
# ==============================================================================

from __future__ import annotations

import hashlib
import json

import yaml
from sqlalchemy import select, text, update
from sqlalchemy.orm import Session

from .config import INITIAL_MODEL_DIR, INITIAL_MODEL_RELATIVE
from .db import Base, engine
from .models import (
    BenchmarkRun,
    ModelVersion,
    RealtimeEvent,
    RealtimeNotificationLog,
    RealtimeSession,
    UserRole,
    VideoJob,
    utcnow,
)


def _load_initial_labels() -> dict[str, str]:
    """Đọc labelmap.json nếu có, nếu không đọc từ data.yaml hoặc dùng mặc định 2 lớp."""
    labelmap_path = INITIAL_MODEL_DIR / "labelmap.json"
    if labelmap_path.is_file():
        return json.loads(labelmap_path.read_text(encoding="utf-8"))
    data_yaml_path = INITIAL_MODEL_DIR / "data.yaml"
    if data_yaml_path.is_file():
        parsed = yaml.safe_load(data_yaml_path.read_text(encoding="utf-8")) or {}
        names = parsed.get("names")
        if isinstance(names, dict) and names:
            return {str(k): str(v) for k, v in names.items()}
        if isinstance(names, list) and names:
            return {str(idx): str(v) for idx, v in enumerate(names)}
    return {"0": "smoke", "1": "fire"}


def _load_initial_summary() -> dict:
    """Đọc run_summary.json nếu tồn tại; fallback rỗng để repo tối giản vẫn khởi chạy an toàn."""
    summary_path = INITIAL_MODEL_DIR / "run_summary.json"
    if summary_path.is_file():
        return json.loads(summary_path.read_text(encoding="utf-8"))
    return {}


def extract_initial_model_metadata(summary: dict) -> tuple[dict, dict]:
    """Trích xuất metrics và config chuẩn từ run_summary.json (hỗ trợ cả format mới và cũ)."""
    raw_metrics = summary.get("metrics")
    if isinstance(raw_metrics, dict) and raw_metrics:
        initial_metrics = raw_metrics
    else:
        test_overall = summary.get("evaluation", {}).get("test", {}).get("overall")
        if isinstance(test_overall, dict) and test_overall:
            initial_metrics = {
                "mAP50": test_overall.get("mAP50"),
                "mAP50-95": test_overall.get("mAP50_95"),
                "precision": test_overall.get("precision"),
                "recall": test_overall.get("recall"),
                "source": "kaggle_test_summary",
            }
        else:
            initial_metrics = {}

    imgsz = summary.get("training", {}).get("imgsz") or summary.get("train_config", {}).get("imgsz", 640)
    iou = summary.get("nms_iou_main") if summary.get("nms_iou_main") is not None else summary.get("iou_threshold_used", 0.5)
    initial_config = {"imgsz": imgsz, "iou": iou}
    return initial_metrics, initial_config


def migrate_feedback_sources() -> None:
    """Cho phép phản hồi tham chiếu đến video cũ hoặc một phiên webcam."""
    with engine.connect() as connection:
        columns = connection.exec_driver_sql("PRAGMA table_info(feedback)").all()
        if not columns:
            return
        names = {row[1] for row in columns}
        job_column = next(row for row in columns if row[1] == "job_id")
        if {"realtime_session_id", "realtime_event_id"}.issubset(names) and not job_column[3]:
            return

        connection.exec_driver_sql("PRAGMA foreign_keys=OFF")
        connection.commit()
        try:
            connection.exec_driver_sql("BEGIN IMMEDIATE")
            connection.exec_driver_sql(
                """CREATE TABLE feedback__new (
                    id VARCHAR(32) NOT NULL PRIMARY KEY,
                    job_id VARCHAR(32) REFERENCES video_jobs(id) ON DELETE CASCADE,
                    realtime_session_id VARCHAR(32) REFERENCES realtime_sessions(id) ON DELETE CASCADE,
                    realtime_event_id VARCHAR(32) REFERENCES realtime_events(id) ON DELETE SET NULL,
                    user_id VARCHAR(32) NOT NULL REFERENCES users(id),
                    detection_id VARCHAR(32) REFERENCES detections(id),
                    video_time_ms INTEGER NOT NULL,
                    image_path VARCHAR(500) NOT NULL,
                    type VARCHAR(30) NOT NULL,
                    expected_class INTEGER,
                    proposed_box JSON,
                    comment VARCHAR(1000),
                    status VARCHAR(20) NOT NULL,
                    created_at DATETIME NOT NULL,
                    CONSTRAINT ck_feedback_one_source CHECK (
                        (job_id IS NOT NULL AND realtime_session_id IS NULL) OR
                        (job_id IS NULL AND realtime_session_id IS NOT NULL)
                    )
                )"""
            )
            old_columns = [
                "id", "job_id", "user_id", "detection_id", "video_time_ms", "image_path",
                "type", "expected_class", "proposed_box", "comment", "status", "created_at",
            ]
            copied = ", ".join(old_columns)
            connection.exec_driver_sql(
                f"INSERT INTO feedback__new ({copied}) SELECT {copied} FROM feedback"
            )
            connection.exec_driver_sql("DROP TABLE feedback")
            connection.exec_driver_sql("ALTER TABLE feedback__new RENAME TO feedback")
            connection.exec_driver_sql(
                "CREATE INDEX IF NOT EXISTS ix_feedback_status_created ON feedback(status, created_at)"
            )
            connection.exec_driver_sql(
                "CREATE INDEX IF NOT EXISTS ix_feedback_realtime_session_id ON feedback(realtime_session_id)"
            )
            connection.exec_driver_sql(
                "CREATE INDEX IF NOT EXISTS ix_feedback_realtime_event_id ON feedback(realtime_event_id)"
            )
            connection.commit()
        except Exception:
            connection.rollback()
            raise
        finally:
            connection.exec_driver_sql("PRAGMA foreign_keys=ON")
            connection.commit()


def initialize_database() -> None:
    from . import models

    Base.metadata.create_all(engine)
    migrate_feedback_sources()
    with Session(engine) as db:
        db.execute(text("DROP TABLE IF EXISTS telegram_credentials"))
        review_columns = {
            row[1] for row in db.execute(text("PRAGMA table_info(feedback_reviews)"))
        }
        if "annotation_status" not in review_columns:
            db.execute(text("ALTER TABLE feedback_reviews ADD COLUMN annotation_status VARCHAR(20)"))
        if "annotations" not in review_columns:
            db.execute(text("ALTER TABLE feedback_reviews ADD COLUMN annotations JSON"))
        camera_columns = {
            row[1] for row in db.execute(text("PRAGMA table_info(cameras)"))
        }
        if "rotation" not in camera_columns:
            db.execute(text("ALTER TABLE cameras ADD COLUMN rotation INTEGER NOT NULL DEFAULT 0"))
        combined = db.execute(
            select(UserRole.user_id)
            .where(UserRole.role.in_(["admin_ops", "admin_model"]))
            .group_by(UserRole.user_id)
            .having(text("count(*) = 2"))
        ).scalars().all()
        if combined:
            if len(combined) != 1 or db.scalar(select(UserRole.user_id).where(UserRole.role == "admin_model", UserRole.user_id != combined[0])):
                raise RuntimeError("Cần tách các tài khoản admin cũ thủ công trước khi khởi động")
            legacy = db.scalar(select(UserRole).where(UserRole.user_id == combined[0], UserRole.role == "admin_model"))
            db.delete(legacy)
            db.flush()
        db.execute(text("CREATE UNIQUE INDEX IF NOT EXISTS uq_single_admin_ops ON user_roles(role) WHERE role = 'admin_ops'"))
        db.execute(text("CREATE UNIQUE INDEX IF NOT EXISTS uq_single_admin_model ON user_roles(role) WHERE role = 'admin_model'"))
        db.execute(
            update(VideoJob)
            .where(VideoJob.status.in_(["processing", "finalizing"]))
            .values(status="interrupted", error_code="worker_restarted")
        )
        db.execute(
            update(RealtimeSession)
            .where(RealtimeSession.status == "running")
            .values(status="interrupted", ended_at=utcnow(), error_code="backend_restarted")
        )
        db.execute(
            update(RealtimeEvent)
            .where(
                RealtimeEvent.status == "active",
                RealtimeEvent.session_id.in_(
                    select(RealtimeSession.id).where(RealtimeSession.status == "interrupted")
                ),
            )
            .values(status="closed")
        )
        db.execute(
            update(RealtimeNotificationLog)
            .where(RealtimeNotificationLog.status == "pending")
            .values(status="failed", error_code="backend_restarted")
        )
        model_path = INITIAL_MODEL_DIR / "best.pt"
        if db.scalar(select(ModelVersion.id).limit(1)) is None:
            if model_path.is_file():
                labels = _load_initial_labels()
                summary = _load_initial_summary()
                initial_metrics, initial_config = extract_initial_model_metadata(summary)
                digest = hashlib.sha256(model_path.read_bytes()).hexdigest()
                db.add(
                    ModelVersion(
                        name=summary.get("run_id", "final_sfd_yolo11n"),
                        artifact_path=INITIAL_MODEL_RELATIVE,
                        sha256=digest,
                        class_map=labels,
                        metrics=initial_metrics,
                        config=initial_config,
                        status="active",
                    )
                )
        elif model_path.is_file():
            digest = hashlib.sha256(model_path.read_bytes()).hexdigest()
            previous = db.scalar(
                select(ModelVersion).where(ModelVersion.artifact_path == "best.pt").limit(1)
            )
            if previous and previous.sha256 == digest:
                previous.artifact_path = INITIAL_MODEL_RELATIVE

            initial_mv = db.scalar(
                select(ModelVersion).where(ModelVersion.artifact_path == INITIAL_MODEL_RELATIVE).limit(1)
            )
            if initial_mv and initial_mv.sha256 == digest:
                should_refresh = not initial_mv.metrics
                if isinstance(initial_mv.metrics, dict) and "benchmark_id" in initial_mv.metrics:
                    bench = db.get(BenchmarkRun, initial_mv.metrics["benchmark_id"])
                    if not bench or not (isinstance(bench.metrics_summary, dict) and "eval_config" in bench.metrics_summary):
                        should_refresh = True
                if should_refresh:
                    summary = _load_initial_summary()
                    initial_metrics, initial_config = extract_initial_model_metadata(summary)
                    if initial_metrics:
                        initial_mv.metrics = initial_metrics
                        initial_mv.config = initial_config
        db.commit()
