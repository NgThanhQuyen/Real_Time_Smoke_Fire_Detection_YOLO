/**
 * ==============================================================================
 * HỆ THỐNG PHÁT HIỆN KHÓI & LỬA THỜI GIAN THỰC (FLARE - REAL-TIME SMOKE & FIRE)
 * File: frontend/src/App.tsx
 * Mô tả: Thành phần giao diện chính của ứng dụng FLARE:
 *        - Điều hướng các màn hình: Landing Page, Giám sát Webcam, Camera IP, Video Jobs,
 *          Bảng điều khiển Vận hành (Admin Ops), Quản trị Mô hình & Gán nhãn (Admin Model).
 *        - Quản lý phiên đăng nhập, song ngữ VI/EN, chế độ Sáng/Tối (Light/Dark mode).
 *        - Tích hợp trợ lý hỏi đáp FLARE Chat Widget.
 * ==============================================================================
 */

import { useEffect, useRef, useState } from "react";
import { api, className, formatDate, formatVideoTime, json } from "./api";
import AnnotationEditor from "./AnnotationEditor";
import type { AnnotationBox } from "./AnnotationEditor";
import type { AdminEvent, AdminJob, Area, BenchmarkComparison, BenchmarkRun, CameraItem, DatasetStatus, DetectedFrame, Detection, Feedback, MlflowRun, MlflowStatus, ModelVersion, Profile, RealtimeSession, RetrainRun, RetrainStats, User, VideoJob } from "./types";
import { TopNavbar } from "./TopNavbar";
import { LandingPageView } from "./LandingPageView";
import { Footer } from "./Footer";
import { AuthModal } from "./AuthModal";
import type { Language } from "./i18n";

declare global {
  interface Window {
    FlareChatWidget?: {
      setRole: (role: string, userId?: string | null) => void;
      open?: () => void;
      close?: () => void;
      toggle?: () => void;
      clear?: () => void;
    };
    flareWidget?: any;
    flareWidgetInstance?: any;
    FlareChatWidgetConfig?: Record<string, any>;
  }
}

function homeArea(user: User): Area {
  return user.roles.includes("admin_ops") ? "events" : user.roles.includes("admin_model") ? "reviews" : "videos";
}

function Brand() {
  return (
    <div className="brand" aria-label="FLARE - Fire Location And Recognition Engine">
      <div className="brand-icon-wrap" aria-hidden="true">
        <video
          src="/mascot_flare.webm"
          autoPlay
          loop
          muted
          playsInline
          className="brand-mascot-video"
          aria-label="FLARE Mascot"
        />
      </div>
      <div className="brand-text">
        <strong className="brand-name">FLARE</strong>
        <span className="brand-tagline">Fire Location &amp; Recognition Engine</span>
      </div>
    </div>
  );
}

const jobLabels: Record<VideoJob["status"], string> = {
  queued: "Đang chờ",
  processing: "Đang phân tích",
  finalizing: "Đang xuất video",
  completed: "Hoàn tất",
  failed: "Thất bại",
  interrupted: "Gián đoạn",
};

const feedbackLabels: Record<string, string> = {
  false_positive: "Phát hiện nhầm",
  false_negative: "Bỏ sót",
  wrong_class: "Sai loại",
  wrong_box: "Sai vị trí box",
};

const modelLabels: Record<string, string> = {
  active: "Đang sử dụng",
  candidate: "Ứng viên",
  retired: "Đã thay thế",
};

function useMessage() {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  return {
    message,
    error,
    success(text: string) {
      setMessage(text);
      setError("");
    },
    fail(reason: unknown) {
      setError(reason instanceof Error ? reason.message : "Đã xảy ra lỗi");
      setMessage("");
    },
    clear() {
      setMessage("");
      setError("");
    },
  };
}

function Notice({ message, error }: { message: string; error: string }) {
  if (!message && !error) return null;
  return <div className={error ? "notice error" : "notice success"} role="status">{error || message}</div>;
}

export function AuthView({ onLogin }: { onLogin: (user: User) => void }) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const notice = useMessage();

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    notice.clear();
    try {
      if (mode === "register" && password !== passwordConfirm) throw new Error("Mật khẩu xác nhận không trùng khớp.");
      const user = await api<User>(`/api/auth/${mode}`, json("POST", mode === "register" ? { username, password, password_confirm: passwordConfirm } : { username, password }));
      onLogin(user);
    } catch (reason) {
      notice.fail(reason);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-intro">
        <Brand />
        <div className="auth-copy">
          <p className="auth-english">Real-Time Fire &amp; Smoke Detection System</p>
          <h1>Hệ thống cảnh báo hỏa hoạn thời gian thực</h1>
          <p className="auth-description">Phân tích video tải lên hoặc bật webcam laptop để xem luồng hình có box dự đoán trực tiếp trên trình duyệt.</p>
          <div className="auth-stats-bar">
            <div className="auth-stat-item">
              <span className="auth-stat-val">YOLOv11</span>
              <span className="auth-stat-lbl">Kiến trúc AI</span>
            </div>
            <div className="auth-stat-item">
              <span className="auth-stat-val">&lt; 50ms</span>
              <span className="auth-stat-lbl">Độ trễ xử lý</span>
            </div>
            <div className="auth-stat-item">
              <span className="auth-stat-val">24/7</span>
              <span className="auth-stat-lbl">Giám sát liên tục</span>
            </div>
          </div>
        </div>
        <div className="small muted">FLARE Safety Engine v1.0 · Bảo mật &amp; Kiểm soát hỏa hoạn</div>
      </section>
      <section className="auth-form-wrap">
        <div className="auth-form-card">
          <p className="eyebrow">Tài khoản</p>
          <h2>{mode === "login" ? "Đăng nhập" : "Tạo tài khoản"}</h2>
          <p className="muted">{mode === "login" ? "Tiếp tục công việc đang theo dõi." : "Tài khoản mới được cấp quyền người dùng."}</p>
          <form onSubmit={submit}>
            <label>Tên tài khoản<input autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} required minLength={3} placeholder="Nhập tên tài khoản" /></label>
            <label>Mật khẩu<input type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} value={password} onChange={(event) => setPassword(event.target.value)} required minLength={mode === "register" ? 10 : undefined} placeholder="••••••••••••" /></label>
            {mode === "register" && <label>Xác nhận mật khẩu<input type="password" autoComplete="new-password" value={passwordConfirm} onChange={(event) => setPasswordConfirm(event.target.value)} required minLength={10} placeholder="••••••••••••" /></label>}
            <Notice message={notice.message} error={notice.error} />
            <button className="button primary full" disabled={busy}>{busy ? "Đang xử lý..." : mode === "login" ? "Đăng nhập" : "Đăng ký"}</button>
          </form>
          <button className="text-button" onClick={() => { setMode(mode === "login" ? "register" : "login"); setPasswordConfirm(""); notice.clear(); }}>
            {mode === "login" ? "Chưa có tài khoản? Đăng ký ngay" : "Đã có tài khoản? Đăng nhập"}
          </button>
        </div>
      </section>
    </main>
  );
}

function Progress({ job }: { job: VideoJob }) {
  const value = job.total_frames ? Math.min(100, Math.round(job.processed_frames / job.total_frames * 100)) : 0;
  const labels: Record<string, string> = {
    queued: "Đang chờ xử lý",
    processing: "Đang phân tích video",
    finalizing: "Đang xuất video kết quả",
    completed: "Hoàn tất",
    failed: "Xử lý thất bại",
    interrupted: "Tác vụ bị gián đoạn",
  };
  return (
    <div className="progress-wrap">
      <div className="progress-label"><strong>{labels[job.status]}</strong><span>{job.status === "processing" ? `${value}%` : ""}</span></div>
      <div className="progress-track"><div style={{ width: `${job.status === "completed" ? 100 : value}%` }} /></div>
    </div>
  );
}

function VideoDetail({ jobId, onBack }: { jobId: string; onBack: () => void }) {
  const [job, setJob] = useState<VideoJob | null>(null);
  const [currentMs, setCurrentMs] = useState(0);
  const [detections, setDetections] = useState<Detection[]>([]);
  const [frames, setFrames] = useState<DetectedFrame[]>([]);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackType, setFeedbackType] = useState("false_positive");
  const [selectedDetection, setSelectedDetection] = useState("");
  const [expectedClass, setExpectedClass] = useState(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const notice = useMessage();

  useEffect(() => {
    let active = true;
    async function refresh() {
      try {
        const value = await api<VideoJob>(`/api/videos/${jobId}`);
        if (active) setJob(value);
      } catch (reason) {
        if (active) notice.fail(reason);
      }
    }
    void refresh();
    const timer = window.setInterval(() => {
      if (active) void refresh();
    }, 2500);
    return () => { active = false; window.clearInterval(timer); };
  }, [jobId]);

  useEffect(() => {
    if (job?.status !== "completed") return;
    api<DetectedFrame[]>(`/api/videos/${jobId}/detected-frames`).then(setFrames).catch(notice.fail);
  }, [jobId, job?.status]);

  async function openFeedback() {
    if (!job) return;
    videoRef.current?.pause();
    const at = Math.round((videoRef.current?.currentTime || 0) * 1000);
    setCurrentMs(at);
    setFeedbackOpen(true);
    setSelectedDetection("");
    const start = Math.max(0, at - 100);
    try {
      const values = await api<Detection[]>(`/api/videos/${job.id}/detections?start_ms=${start}&end_ms=${at + 100}`);
      const nearest = values.length ? Math.min(...values.map((item) => Math.abs(item.video_time_ms - at))) : 999999;
      setDetections(values.filter((item) => Math.abs(item.video_time_ms - at) === nearest));
    } catch (reason) {
      notice.fail(reason);
    }
  }

  async function sendFeedback(event: React.FormEvent) {
    event.preventDefault();
    if (!job) return;
    setSubmitting(true);
    try {
      await api(`/api/videos/${job.id}/feedback`, json("POST", {
        video_time_ms: currentMs,
        type: feedbackType,
        detection_id: feedbackType === "false_negative" ? null : selectedDetection,
        expected_class: feedbackType === "false_negative" || feedbackType === "wrong_class" ? expectedClass : null,
        comment,
      }));
      notice.success("Đã gửi phản hồi cho quản trị mô hình.");
      setFeedbackOpen(false);
      setComment("");
    } catch (reason) {
      notice.fail(reason);
    } finally {
      setSubmitting(false);
    }
  }

  async function retry() {
    try {
      const updated = await api<VideoJob>(`/api/videos/${jobId}/retry`, { method: "POST" });
      setJob(updated);
      notice.success("Đã đưa tác vụ vào hàng chờ xử lý lại.");
    } catch (reason) {
      notice.fail(reason);
    }
  }

  if (!job) return <div className="page"><button className="text-button" onClick={onBack}>Quay lại lịch sử</button><Notice message={notice.message} error={notice.error} /><p>Đang tải tác vụ...</p></div>;
  return (
    <div className="page">
      <button className="text-button back" onClick={onBack}>Quay lại lịch sử</button>
      <div className="page-header"><div><p className="eyebrow">Chi tiết tác vụ</p><h1>{job.original_name}</h1><p className="muted">Tải lên {formatDate(job.created_at)} · Video đã tải lên, không phải camera trực tiếp</p></div><span className={`status ${job.status}`}>{jobLabels[job.status]}</span></div>
      <Notice message={notice.message} error={notice.error} />
      {job.status !== "completed" ? (
        <section className="work-surface">
          <Progress job={job} />
          {job.error_code && <p className="muted">Mã lỗi: {job.error_code}</p>}
          {(job.status === "failed" || job.status === "interrupted") && <button className="button secondary" onClick={retry}>Chạy lại tác vụ</button>}
          <p className="muted">Bạn có thể rời trang. Tác vụ tiếp tục xử lý ở backend.</p>
        </section>
      ) : (
        <>
          <div className="detail-layout">
            <section className="player-section">
              <video ref={videoRef} controls preload="metadata" src={job.video_url || undefined} onTimeUpdate={(event) => setCurrentMs(Math.round(event.currentTarget.currentTime * 1000))} />
              <div className="player-action"><span>Khung hiện tại: {formatVideoTime(currentMs)}</span><button className="button secondary" onClick={openFeedback}>Báo dự đoán sai tại đây</button></div>
            </section>
            <aside className="detail-side">
              <h2>Tóm tắt xử lý</h2>
              <dl className="metric-list">
                <div><dt>Thời lượng video</dt><dd>{formatVideoTime(job.duration_ms)}</dd></div>
                <div><dt>Khung đã xử lý</dt><dd>{job.processed_frames.toLocaleString("vi-VN")}</dd></div>
                <div><dt>Khung có phát hiện</dt><dd>{job.detected_frames.toLocaleString("vi-VN")}</dd></div>
                <div><dt>Sự kiện</dt><dd>{job.events_count}</dd></div>
                <div><dt>Thời gian xử lý</dt><dd>{job.processing_ms ? (job.processing_ms / 1000).toFixed(1) + " giây" : "Chưa có"}</dd></div>
                <div><dt>Tốc độ xử lý</dt><dd>{job.processing_ms ? (job.processed_frames / (job.processing_ms / 1000)).toFixed(1) + " khung/giây" : "Chưa có"}</dd></div>
              </dl>
              <p className="small muted">Các số liệu này mô tả quá trình xử lý, không phải Precision, Recall hay mAP.</p>
            </aside>
          </div>
          <section className="section-block">
            <div className="section-heading"><div><p className="eyebrow">Dự đoán từng khung</p><h2>Khung hình có box</h2></div><p className="muted">Chọn ảnh để tua video và phản hồi dự đoán sai. Tối đa 48 ảnh, lấy mẫu theo mỗi nửa giây.</p></div>
            {frames.length ? <div className="evidence-grid">
              {frames.map((frame) => <button key={frame.frame_index} className="evidence-item" onClick={() => { if (videoRef.current) { videoRef.current.currentTime = frame.video_time_ms / 1000; videoRef.current.pause(); } setCurrentMs(frame.video_time_ms); }}>
                <img src={frame.image_url} alt={`Khung ${frame.frame_index} có dự đoán`} loading="lazy" />
                <span><strong>Khung {frame.frame_index}</strong><small>{formatVideoTime(frame.video_time_ms)} · {Math.round(frame.confidence * 100)}%</small></span>
              </button>)}
            </div> : <p className="empty-state">Không có box nào trong video. Bạn vẫn có thể tạm dừng video và báo trường hợp bị bỏ sót.</p>}
          </section>
          <section className="section-block">
            <div className="section-heading"><div><p className="eyebrow">Bằng chứng</p><h2>Mốc phát hiện</h2></div><p className="muted">Chọn ảnh để tua video tới đúng thời điểm.</p></div>
            {job.events?.length ? <div className="evidence-grid">
              {job.events.map((item) => <button key={item.id} className="evidence-item" onClick={() => { if (videoRef.current) videoRef.current.currentTime = item.start_ms / 1000; }}>
                {item.evidence_id && <img src={`/api/videos/${job.id}/evidence/${item.evidence_id}`} alt={`Bằng chứng ${className(item.class_id)}`} />}
                <span><strong>{className(item.class_id)}</strong><small>{formatVideoTime(item.start_ms)} – {formatVideoTime(item.end_ms)} · {Math.round(item.peak_confidence * 100)}%</small></span>
              </button>)}
            </div> : <p className="empty-state">Không có sự kiện lửa hoặc khói được chốt trong video này.</p>}
          </section>
          {feedbackOpen && <div className="modal-backdrop" onClick={() => setFeedbackOpen(false)}><section className="modal" onClick={(event) => event.stopPropagation()}>
            <div className="modal-head"><div><p className="eyebrow">Phản hồi dự đoán</p><h2>Khung {formatVideoTime(currentMs)}</h2></div><button className="text-button" onClick={() => setFeedbackOpen(false)}>Đóng</button></div>
            <form onSubmit={sendFeedback}>
              <label>Vấn đề
                <select value={feedbackType} onChange={(event) => setFeedbackType(event.target.value)}>
                  <option value="false_positive">Phát hiện nhầm</option><option value="false_negative">Bỏ sót lửa hoặc khói</option>
                  <option value="wrong_class">Sai loại</option><option value="wrong_box">Sai vị trí box</option>
                </select>
              </label>
              {feedbackType !== "false_negative" && <label>Box cần phản hồi
                <select value={selectedDetection} onChange={(event) => setSelectedDetection(event.target.value)} required>
                  <option value="">Chọn box ở khung này</option>
                  {detections.map((item) => <option key={item.id} value={item.id}>{className(item.class_id)} · {Math.round(item.confidence * 100)}% · khung {item.frame_index}</option>)}
                </select>
                {!detections.length && <span className="field-note">Không có box gần thời điểm này. Hãy chọn “Bỏ sót lửa hoặc khói” hoặc tua tới khung có box.</span>}
              </label>}
              {(feedbackType === "false_negative" || feedbackType === "wrong_class") && <label>Loại đúng
                <select value={expectedClass} onChange={(event) => setExpectedClass(Number(event.target.value))}><option value={0}>Khói</option><option value={1}>Lửa</option></select>
              </label>}
              <label>Mô tả thêm<textarea value={comment} onChange={(event) => setComment(event.target.value)} rows={3} placeholder="Ví dụ: đây là mây, không phải khói." /></label>
              <p className="small muted">Quản trị mô hình sẽ xem ảnh gốc và kiểm tra lại trước khi dùng phản hồi cho huấn luyện.</p>
              <button className="button primary" disabled={submitting || (feedbackType !== "false_negative" && !selectedDetection)}>{submitting ? "Đang gửi..." : "Gửi phản hồi"}</button>
            </form>
          </section></div>}
        </>
      )}
    </div>
  );
}

function VideosView() {
  const [jobs, setJobs] = useState<VideoJob[]>([]);
  const [feedback, setFeedback] = useState<Feedback[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const notice = useMessage();

  useEffect(() => {
    let active = true;
    async function refresh() {
      try {
        const [values, reports] = await Promise.all([api<VideoJob[]>("/api/videos"), api<Feedback[]>("/api/me/feedback")]);
        if (active) { setJobs(values); setFeedback(reports); }
      } catch (reason) {
        if (active) notice.fail(reason);
      }
    }
    void refresh();
    const timer = window.setInterval(refresh, 3000);
    return () => { active = false; window.clearInterval(timer); };
  }, []);

  async function upload(event: React.FormEvent) {
    event.preventDefault();
    if (!file) return;
    setBusy(true);
    notice.clear();
    const form = new FormData();
    form.append("file", file);
    try {
      const job = await api<VideoJob>("/api/videos", { method: "POST", body: form });
      setJobs((previous) => [job, ...previous]);
      setSelected(job.id);
      setFile(null);
    } catch (reason) {
      notice.fail(reason);
    } finally {
      setBusy(false);
    }
  }

  async function deleteJob(job: VideoJob) {
    if (!window.confirm(`Xóa video ${job.original_name} cùng sự kiện và phản hồi liên quan?`)) return;
    try {
      await api(`/api/videos/${job.id}`, { method: "DELETE" });
      setJobs((items) => items.filter((item) => item.id !== job.id));
      setFeedback((items) => items.filter((item) => item.job_id !== job.id));
      notice.success("Đã xóa video và dữ liệu liên quan.");
    } catch (reason) { notice.fail(reason); }
  }

  async function deleteReport(item: Feedback) {
    if (!window.confirm("Xóa phản hồi này?")) return;
    try {
      await api(`/api/feedback/${item.id}`, { method: "DELETE" });
      setFeedback((items) => items.filter((report) => report.id !== item.id));
      notice.success("Đã xóa phản hồi.");
    } catch (reason) { notice.fail(reason); }
  }

  if (selected) return <VideoDetail jobId={selected} onBack={() => setSelected(null)} />;
  return <div className="page">
    <div className="page-header"><div><p className="eyebrow">Không gian người dùng</p><h1>Phân tích video</h1><p className="muted">Mỗi lần tải một video. Bạn có thể tạo nhiều tác vụ và xem lại lịch sử.</p></div></div>
    <Notice message={notice.message} error={notice.error} />
    <section className="upload-zone">
      <div className="upload-zone-info">
        <p className="eyebrow">Tác vụ mới</p>
        <h2>Chọn video cần phân tích</h2>
        <p>Hệ thống xử lý video trên máy, sau đó xuất bản có box để bạn xem lại.</p>
        <div className="spec-badges">
          <span className="spec-badge">MP4</span>
          <span className="spec-badge">Tối đa 30s</span>
          <span className="spec-badge">Tối đa 50 MB</span>
          <span className="spec-badge">Đầu vào tới 4K, 60 FPS</span>
          <span className="spec-badge">Xuất 720p</span>
        </div>
      </div>
      <form onSubmit={upload}>
        <label className="file-input">
          <svg className="file-input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242" />
            <path d="M12 12v9" /><path d="m16 16-4-4-4 4" />
          </svg>
          <span className="file-input-label">{file ? file.name : "Chọn tệp MP4 từ máy tính"}</span>
          <input type="file" accept=".mp4,video/mp4" onChange={(event) => setFile(event.target.files?.[0] || null)} required />
        </label>
        {file && <span className="file-name">{file.name}</span>}
        <button className="button primary" disabled={!file || busy}>{busy ? "Đang xử lý..." : "Bắt đầu phân tích"}</button>
      </form>
    </section>
    <section className="section-block">
      <div className="section-heading"><div><p className="eyebrow">Lịch sử của bạn</p><h2>Các video đã tải</h2></div><span className="count-label">{jobs.length} tác vụ</span></div>
      {jobs.length ? <div className="table-scroll"><table><thead><tr><th>Video</th><th>Thời gian</th><th>Trạng thái</th><th>Sự kiện</th><th></th></tr></thead><tbody>
        {jobs.map((job) => <tr key={job.id}><td><strong>{job.original_name}</strong><small>{formatVideoTime(job.duration_ms)}</small></td><td>{formatDate(job.created_at)}</td><td><span className={`status ${job.status}`}>{jobLabels[job.status]}</span></td><td>{job.events_count}</td><td><button className="text-button" onClick={() => setSelected(job.id)}>Xem chi tiết</button>{!(["queued", "processing", "finalizing"] as string[]).includes(job.status) && <button className="text-button danger-text" onClick={() => void deleteJob(job)}>Xóa</button>}</td></tr>)}
      </tbody></table></div> : <p className="empty-state">Chưa có video nào. Tải một video để bắt đầu.</p>}
    </section>
    <section className="section-block">
      <div className="section-heading"><div><p className="eyebrow">Phản hồi của bạn</p><h2>Khung hình đã báo sai</h2></div><span className="count-label">{feedback.length} phản hồi</span></div>
      {feedback.length ? <div className="evidence-grid">{feedback.map((item) => <div key={item.id}><button className="evidence-item" onClick={() => setSelected(item.job_id)}>
        <img src={item.image_url} alt={`Ảnh phản hồi ${feedbackLabels[item.type] || item.type}`} loading="lazy" />
        <span><strong>{feedbackLabels[item.type] || item.type}</strong><small>{formatVideoTime(item.video_time_ms)} · {item.status === "pending" ? "Chờ duyệt" : item.status === "accepted" ? "Đã chấp nhận" : "Đã từ chối"}</small></span>
      </button><button className="text-button danger-text" onClick={() => void deleteReport(item)}>Xóa phản hồi</button></div>)}</div> : <p className="empty-state">Bạn chưa gửi phản hồi dự đoán nào.</p>}
    </section>
  </div>;
}

type RealtimeDetection = { class_id: number; confidence: number; xyxy: [number, number, number, number] };

function RealtimeView() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const resultCanvasRef = useRef<HTMLCanvasElement>(null);
  const captureCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const socketRef = useRef<WebSocket | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const detectionsRef = useRef<RealtimeDetection[]>([]);
  const busyUntilRef = useRef(0);
  const pendingRef = useRef(false);
  const inferenceCountRef = useRef(0);
  const fpsWindowStartedRef = useRef(0);
  const camFrameCountRef = useRef(0);
  const camFpsWindowStartedRef = useRef(0);
  const camFpsRef = useRef(30.0);
  const aiFpsRef = useRef(0.0);
  const aiLatencyRef = useRef<number | null>(null);
  const modelNameRef = useRef("");
  const [showOsd, setShowOsd] = useState(true);
  const showOsdRef = useRef(true);

  function toggleOsd() {
    setShowOsd((prev) => {
      const next = !prev;
      showOsdRef.current = next;
      return next;
    });
  }
  const [starting, setStarting] = useState(false);
  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState("Webcam chưa được bật.");
  const [latency, setLatency] = useState<number | null>(null);
  const [fps, setFps] = useState<number | null>(null);
  const [modelName, setModelName] = useState("");
  const [zaloNotice, setZaloNotice] = useState("Zalo chưa được kiểm tra.");
  const [error, setError] = useState("");
  const [sessionId, setSessionId] = useState("");
  const [sessionStartedAt, setSessionStartedAt] = useState("");
  const [sessions, setSessions] = useState<RealtimeSession[]>([]);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackType, setFeedbackType] = useState("false_positive");
  const [expectedClass, setExpectedClass] = useState<0 | 1>(1);
  const [feedbackComment, setFeedbackComment] = useState("");
  const [feedbackBusy, setFeedbackBusy] = useState(false);
  const feedbackNotice = useMessage();

  const gridRef = useRef<HTMLDivElement>(null);
  const rawPanelRef = useRef<HTMLElement>(null);
  const predPanelRef = useRef<HTMLElement>(null);
  const [fsMode, setFsMode] = useState<"none" | "both" | "raw" | "pred">("none");
  const [facingMode, setFacingMode] = useState<"user" | "environment">("user");
  const [viewMode, setViewMode] = useState<"both" | "pred" | "raw">("both");

  useEffect(() => {
    const handleFsChange = () => {
      const el = document.fullscreenElement;
      if (el === gridRef.current) setFsMode("both");
      else if (el === rawPanelRef.current) setFsMode("raw");
      else if (el === predPanelRef.current) setFsMode("pred");
      else setFsMode("none");
    };
    document.addEventListener("fullscreenchange", handleFsChange);
    return () => document.removeEventListener("fullscreenchange", handleFsChange);
  }, []);

  async function toggleFullscreen(target: "both" | "raw" | "pred") {
    if (document.fullscreenElement) {
      try {
        await document.exitFullscreen();
      } catch {}
      setFsMode("none");
      return;
    }
    let targetEl: HTMLElement | null = null;
    if (target === "both") targetEl = gridRef.current;
    else if (target === "raw") targetEl = rawPanelRef.current;
    else if (target === "pred") targetEl = predPanelRef.current;

    if (targetEl && targetEl.requestFullscreen) {
      try {
        await targetEl.requestFullscreen();
        setFsMode(target);
      } catch {
        setFsMode((prev) => (prev === target ? "none" : target));
      }
    } else {
      setFsMode((prev) => (prev === target ? "none" : target));
    }
  }

  async function toggleCameraFacing() {
    const nextFacing = facingMode === "user" ? "environment" : "user";
    setFacingMode(nextFacing);
    if (running) {
      stop();
      window.setTimeout(() => {
        void start(nextFacing);
      }, 350);
    }
  }

  async function refreshSessions() {
    try { setSessions(await api<RealtimeSession[]>("/api/realtime-sessions")); }
    catch (reason) { feedbackNotice.fail(reason); }
  }

  async function deleteRealtimeSession(id: string) {
    if (!window.confirm("Xóa phiên webcam và các ảnh minh chứng/phản hồi liên quan?")) return;
    try {
      await api(`/api/realtime-sessions/${id}`, { method: "DELETE" });
      await refreshSessions();
    } catch (reason) { feedbackNotice.fail(reason); }
  }

  async function reportRealtimeEvent(eventId: string) {
    if (!window.confirm("Gửi cảnh báo này cho admin mô hình kiểm tra là phát hiện nhầm?")) return;
    try {
      await api(`/api/realtime-events/${eventId}/feedback`, json("POST", {
        type: "false_positive",
        expected_class: null,
        comment: "User báo cảnh báo webcam là phát hiện nhầm.",
      }));
      feedbackNotice.success("Đã gửi cảnh báo webcam cùng ảnh minh chứng cho admin mô hình.");
    } catch (reason) { feedbackNotice.fail(reason); }
  }

  useEffect(() => { void refreshSessions(); }, []);

  function stop() {
    socketRef.current?.close();
    socketRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    detectionsRef.current = [];
    pendingRef.current = false;
    setStarting(false);
    setRunning(false);
    setStatus("Webcam đã dừng.");
    window.setTimeout(() => { void refreshSessions(); }, 250);
  }

  async function submitRealtimeFeedback(event: React.FormEvent) {
    event.preventDefault();
    const video = videoRef.current;
    const canvas = captureCanvasRef.current;
    if (!sessionId || !video || !canvas || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
      feedbackNotice.fail(new Error("Chưa có khung hình webcam để gửi phản hồi."));
      return;
    }
    const context = canvas.getContext("2d");
    if (!context) return;
    const scale = Math.min(1, 960 / video.videoWidth, 960 / video.videoHeight);
    canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
    canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    setFeedbackBusy(true);
    try {
      const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((value) => value ? resolve(value) : reject(new Error("Không chụp được khung hình.")), "image/jpeg", 0.88));
      const form = new FormData();
      form.append("elapsed_ms", String(Math.max(0, Date.now() - Date.parse(sessionStartedAt))));
      form.append("type", feedbackType);
      if (feedbackType === "false_negative" || feedbackType === "wrong_class") form.append("expected_class", String(expectedClass));
      if (feedbackComment.trim()) form.append("comment", feedbackComment.trim());
      form.append("frame", blob, "webcam-feedback.jpg");
      await api(`/api/realtime-sessions/${sessionId}/feedback`, { method: "POST", body: form });
      feedbackNotice.success("Đã gửi ảnh và phản hồi webcam cho admin mô hình xem xét.");
      setFeedbackOpen(false);
      setFeedbackComment("");
      await refreshSessions();
    } catch (reason) { feedbackNotice.fail(reason); }
    finally { setFeedbackBusy(false); }
  }

  useEffect(() => {
    let frameRequest = 0;
    let lastSentAt = 0;
    fpsWindowStartedRef.current = performance.now();
    const captureCanvas = document.createElement("canvas");
    captureCanvasRef.current = captureCanvas;

    const render = (now: number) => {
      const video = videoRef.current;
      const canvas = resultCanvasRef.current;

      if (video && video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
        const width = video.videoWidth;
        const height = video.videoHeight;

        if (width > 0 && height > 0) {
          // 1. Luôn vẽ hình ảnh webcam và box dự đoán lên canvas nếu canvas đang có trong DOM
          if (canvas) {
            if (canvas.width !== width || canvas.height !== height) {
              canvas.width = width;
              canvas.height = height;
            }
            const context = canvas.getContext("2d");
            if (context) {
              context.drawImage(video, 0, 0, width, height);
              context.lineWidth = Math.max(2, width / 480);
              context.font = `700 ${Math.max(14, width / 38)}px Inter, Arial, sans-serif`;
              for (const detection of detectionsRef.current) {
                const [x1, y1, x2, y2] = detection.xyxy;
                const color = detection.class_id === 0 ? "#3f8de7" : "#d95143";
                const label = `${detection.class_id === 0 ? "Khói" : "Lửa"} ${Math.round(detection.confidence * 100)}%`;
                context.strokeStyle = color;
                context.fillStyle = color;
                context.strokeRect(x1, y1, x2 - x1, y2 - y1);
                const textWidth = context.measureText(label).width;
                const textTop = Math.max(0, y1 - 28);
                context.fillRect(x1, textTop, textWidth + 12, 27);
                context.fillStyle = "#fff";
                context.fillText(label, x1 + 6, textTop + 19);
              }

              // 1.2. Đo tốc độ hiển thị khung hình camera thực tế (Display FPS)
              camFrameCountRef.current += 1;
              if (now - camFpsWindowStartedRef.current >= 1000) {
                camFpsRef.current = Math.round((camFrameCountRef.current * 1000) / (now - camFpsWindowStartedRef.current) * 10) / 10;
                camFrameCountRef.current = 0;
                camFpsWindowStartedRef.current = now;
              }

              // 1.3. Vẽ bảng chỉ số kỹ thuật OSD (On-Screen Display Telemetry HUD)
              let osdBottomY = 0;
              let osdRightX = 0;

              if (showOsdRef.current) {
                const osdPad = Math.max(8, Math.round(width / 75));
                const osdFont = Math.max(11, Math.round(width / 58));
                const osdLineH = Math.round(osdFont * 1.45);
                const osdW = Math.min(width - 2 * osdPad, Math.max(260, Math.round(width * 0.42)));
                const osdH = osdLineH * 5 + osdPad * 1.5;

                osdBottomY = osdPad + osdH;
                osdRightX = osdPad + osdW;

                context.save();
                context.beginPath();
                context.fillStyle = "rgba(10, 15, 29, 0.88)";
                context.strokeStyle = "rgba(56, 189, 248, 0.45)";
                context.lineWidth = 1.5;
                if (typeof (context as any).roundRect === "function") {
                  (context as any).roundRect(osdPad, osdPad, osdW, osdH, 8);
                } else {
                  context.rect(osdPad, osdPad, osdW, osdH);
                }
                context.fill();
                context.stroke();

                context.font = `600 ${osdFont}px 'JetBrains Mono', Consolas, Monaco, monospace`;
                context.textBaseline = "top";

                const textX = osdPad + 10;
                let textY = osdPad + 8;

                // Dòng 1: Trạng thái Camera LIVE + Giờ thực tế
                const timeStr = new Date().toLocaleTimeString();
                context.fillStyle = "#22c55e";
                context.fillText(`● CCTV LIVE · ${timeStr}`, textX, textY);
                textY += osdLineH;

                // Dòng 2: Display FPS & Độ phân giải camera
                context.fillStyle = "#f8fafc";
                context.fillText(`Display: ${camFpsRef.current.toFixed(1)} FPS | Cam: ${width}x${height}`, textX, textY);
                textY += osdLineH;

                // Dòng 3: AI Inference FPS & Độ trễ
                context.fillStyle = "#38bdf8";
                const latStr = aiLatencyRef.current !== null ? `${aiLatencyRef.current} ms` : "--";
                context.fillText(`AI Rate: ${aiFpsRef.current.toFixed(1)} FPS | Latency: ${latStr}`, textX, textY);
                textY += osdLineH;

                // Dòng 4: Giao thức WebSocket & Tiết lưu 500ms
                context.fillStyle = "#cbd5e1";
                context.fillText(`Protocol: WebSocket | Throttle: 500ms`, textX, textY);
                textY += osdLineH;

                // Dòng 5: Tên model & Queue buffer
                const modelDisplay = (modelNameRef.current || "YOLO11n").slice(0, 20);
                context.fillStyle = "#fbbf24";
                context.fillText(`Model: ${modelDisplay} | Queue: 0`, textX, textY);

                context.restore();
              }

              // 1.4. Nếu có phát hiện Lửa hoặc Khói: Luôn vẽ badge cảnh báo nổi bật
              if (detectionsRef.current.length > 0) {
                const hasFire = detectionsRef.current.some((d) => d.class_id === 1);
                const hasSmoke = detectionsRef.current.some((d) => d.class_id === 0);
                const alertText = hasFire && hasSmoke ? "CẢNH BÁO: LỬA & KHÓI!" : hasFire ? "CẢNH BÁO: PHÁT HIỆN LỬA!" : "CẢNH BÁO: PHÁT HIỆN KHÓI!";

                context.save();
                context.font = `700 ${Math.max(12, Math.round(width / 44))}px Inter, Arial, sans-serif`;
                const alertW = context.measureText(alertText).width + 24;
                const alertH = Math.max(28, Math.round(width / 28));
                const badgePad = Math.max(8, Math.round(width / 75));

                let alertX = width - alertW - badgePad;
                let alertY = badgePad;
                if (showOsdRef.current && alertX < osdRightX + 12) {
                  alertX = badgePad;
                  alertY = osdBottomY + 8;
                }

                context.beginPath();
                context.fillStyle = hasFire ? "#d95143" : "#3f8de7";
                if (typeof (context as any).roundRect === "function") {
                  (context as any).roundRect(alertX, alertY, alertW, alertH, 6);
                } else {
                  context.rect(alertX, alertY, alertW, alertH);
                }
                context.fill();

                context.fillStyle = "#ffffff";
                context.textBaseline = "middle";
                context.fillText(alertText, alertX + 12, alertY + alertH / 2);
                context.restore();
              }
            }
          }

          // 2. Gửi khung hình qua WebSocket lên backend để suy luận YOLOv11
          if (
            socketRef.current?.readyState === WebSocket.OPEN &&
            !pendingRef.current &&
            now >= busyUntilRef.current &&
            now - lastSentAt >= 500
          ) {
            const captureContext = captureCanvas.getContext("2d");
            if (captureContext) {
              const scale = Math.min(1, 960 / width, 960 / height);
              const captureWidth = Math.max(1, Math.round(width * scale));
              const captureHeight = Math.max(1, Math.round(height * scale));
              if (captureCanvas.width !== captureWidth || captureCanvas.height !== captureHeight) {
                captureCanvas.width = captureWidth;
                captureCanvas.height = captureHeight;
              }
              captureContext.drawImage(video, 0, 0, captureWidth, captureHeight);
              pendingRef.current = true;
              lastSentAt = now;
              captureCanvas.toBlob((blob) => {
                if (!blob || socketRef.current?.readyState !== WebSocket.OPEN) {
                  pendingRef.current = false;
                  return;
                }
                void blob.arrayBuffer().then((buffer) => {
                  if (socketRef.current?.readyState === WebSocket.OPEN) {
                    socketRef.current.send(buffer);
                  } else {
                    pendingRef.current = false;
                  }
                }).catch(() => {
                  pendingRef.current = false;
                });
              }, "image/jpeg", 0.72);
            }
          }
        }
      }
      frameRequest = window.requestAnimationFrame(render);
    };

    frameRequest = window.requestAnimationFrame(render);
    return () => {
      window.cancelAnimationFrame(frameRequest);
      socketRef.current?.close();
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  useEffect(() => {
    // Tự động bật webcam nếu được điều khiển từ Flare AI
    if ((window as any).__flareAutoStartWebcam) {
      delete (window as any).__flareAutoStartWebcam;
      const timer = setTimeout(() => {
        void start();
      }, 350);
      return () => clearTimeout(timer);
    }

    const handleWebcamToggle = (e: Event) => {
      const state = (e as CustomEvent).detail?.state;
      if (state === "start") {
        void start();
      } else if (state === "stop") {
        void stop();
      }
    };

    window.addEventListener("flare-webcam-toggle", handleWebcamToggle);
    return () => {
      window.removeEventListener("flare-webcam-toggle", handleWebcamToggle);
    };
  }, []);

  async function start(activeFacing: "user" | "environment" = facingMode) {
    if (starting || running) return;
    setStarting(true);
    setError("");
    setLatency(null);
    aiLatencyRef.current = null;
    setFps(null);
    aiFpsRef.current = 0.0;
    setModelName("");
    modelNameRef.current = "";
    setZaloNotice("Đang kiểm tra kết nối Zalo...");
    busyUntilRef.current = 0;
    pendingRef.current = false;
    detectionsRef.current = [];
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error("Trình duyệt không hỗ trợ webcam hoặc trang chưa chạy trên localhost/HTTPS.");
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: { ideal: activeFacing },
          width: { ideal: 1280 },
          height: { ideal: 720 },
          frameRate: { ideal: 15, max: 30 },
        },
      });
      streamRef.current = stream;
      const video = videoRef.current;
      if (!video) throw new Error("Không tìm thấy vùng xem camera.");
      video.srcObject = stream;
      await video.play();
      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const socket = new WebSocket(`${protocol}//${window.location.host}/api/realtime`);
      socket.binaryType = "arraybuffer";
      socketRef.current = socket;
      socket.onopen = () => { setStarting(false); setRunning(true); setStatus("Đang kết nối bộ dự đoán..."); };
      socket.onmessage = (event) => {
        if (typeof event.data !== "string") return;
        let message: { type: string; model?: string; zalo_status?: string; status?: string; latency_ms?: number; width?: number; height?: number; detections?: RealtimeDetection[]; message?: string; session_id?: string; session_started_at?: string };
        try { message = JSON.parse(event.data); } catch { return; }
        if (message.type === "ready") {
          setStatus("Đang dự đoán trực tiếp từ webcam.");
          setModelName(message.model || "");
          modelNameRef.current = message.model || "";
          setSessionId(message.session_id || "");
          setSessionStartedAt(message.session_started_at || new Date().toISOString());
          setZaloNotice(message.zalo_status === "verified"
            ? "Bot Zalo đã xác minh; cảnh báo và tin nhắc sẽ gửi khi phát hiện còn duy trì."
            : message.zalo_status === "unverified"
              ? "Bot Zalo đã lưu nhưng chưa xác minh nên chưa thể nhận cảnh báo."
              : message.zalo_status === "error"
                ? "Không giải mã được cấu hình Zalo; hãy kết nối lại bot trong hồ sơ."
                : "Chưa kết nối bot Zalo; dự đoán webcam vẫn hoạt động nhưng không gửi thông báo.");
        } else if (message.type === "prediction") {
          pendingRef.current = false;
          const scaleX = videoRef.current && message.width ? videoRef.current.videoWidth / message.width : 1;
          const scaleY = videoRef.current && message.height ? videoRef.current.videoHeight / message.height : 1;
          detectionsRef.current = (message.detections || []).map((detection) => ({
            ...detection,
            xyxy: [detection.xyxy[0] * scaleX, detection.xyxy[1] * scaleY, detection.xyxy[2] * scaleX, detection.xyxy[3] * scaleY] as [number, number, number, number],
          }));
          const currentLatency = message.latency_ms ?? null;
          setLatency(currentLatency);
          aiLatencyRef.current = currentLatency;
          inferenceCountRef.current += 1;
          const now = performance.now();
          if (now - fpsWindowStartedRef.current >= 2000) {
            const calculatedFps = Math.round((inferenceCountRef.current * 1000 / (now - fpsWindowStartedRef.current)) * 10) / 10;
            setFps(calculatedFps);
            aiFpsRef.current = calculatedFps;
            inferenceCountRef.current = 0;
            fpsWindowStartedRef.current = now;
          }
          setStatus(detectionsRef.current.length ? `Có ${detectionsRef.current.length} box trên khung hình hiện tại.` : "Không có box trên khung hình hiện tại.");
        } else if (message.type === "busy") {
          pendingRef.current = false;
          busyUntilRef.current = performance.now() + 3000;
          detectionsRef.current = [];
          setStatus("Worker đang xử lý video tải lên; webcam sẽ thử lại sau.");
        } else if (message.type === "frame_error") {
          pendingRef.current = false;
          setStatus(message.message || "Không thể xử lý khung hình.");
        } else if (message.type === "zalo_status") {
          setZaloNotice(message.message || (message.status === "sent" ? "Đã gửi thông báo webcam qua Zalo." : "Không gửi được thông báo webcam qua Zalo."));
        }
      };
      socket.onerror = () => setError("Không kết nối được máy chủ dự đoán. Hãy kiểm tra backend đang chạy.");
      socket.onclose = (event) => {
        pendingRef.current = false;
        if (socketRef.current === socket) socketRef.current = null;
        streamRef.current?.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        if (videoRef.current) videoRef.current.srcObject = null;
        setStarting(false);
        setRunning(false);
        if (event.code === 4401) setError("Phiên đăng nhập hết hạn. Hãy đăng nhập lại.");
        else if (event.code === 4403) setError("Nguồn kết nối webcam không được chấp nhận.");
        else if (event.code === 4409) setError("Tài khoản này đang có một phiên webcam khác. Hãy dừng phiên đó rồi thử lại.");
        else if (event.code !== 1000 && event.code !== 1001) setError(event.reason || "Kết nối webcam đã đóng.");
        setStatus("Webcam đã dừng.");
        void refreshSessions();
      };
    } catch (reason) {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      setStarting(false);
      setRunning(false);
      setError(reason instanceof Error ? reason.message : "Không thể khởi động webcam.");
    }
  }

  return <div className="page realtime-page">
    <div className="page-header"><div><p className="eyebrow">Dự đoán trực tiếp</p><h1>Webcam &amp; Camera trực tiếp</h1><p className="muted">Hai khung hình chạy liên tục: camera gốc và cùng luồng hình có box dự đoán. Máy chủ xử lý tối đa khoảng 2 khung hình mỗi giây; video xem trước vẫn chạy theo camera.</p></div></div>
    <div className="realtime-toolbar">
      <div className="realtime-status-pill">
        <span className={`realtime-indicator ${running ? "on" : ""}`} />
        <span>{status}</span>
      </div>
      <div className="realtime-metrics">
        {modelName && <span className="metric-pill">Mô hình: {modelName}</span>}
        {latency !== null && <span className="metric-pill">Độ trễ: {latency} ms</span>}
        {fps !== null && <span className="metric-pill">Tốc độ: {fps} khung/giây</span>}
      </div>
      <div className="segmented-control" role="group" aria-label="Chế độ hiển thị">
        <button
          type="button"
          className={viewMode === "both" ? "active" : ""}
          onClick={() => setViewMode("both")}
          title="Xem đồng thời cả camera gốc và kết quả"
        >
          Cả 2
        </button>
        <button
          type="button"
          className={viewMode === "pred" ? "active" : ""}
          onClick={() => setViewMode("pred")}
          title="Chỉ xem luồng có box dự đoán"
        >
          Dự đoán
        </button>
        <button
          type="button"
          className={viewMode === "raw" ? "active" : ""}
          onClick={() => setViewMode("raw")}
          title="Chỉ xem camera gốc"
        >
          Camera
        </button>
      </div>
      <button
        type="button"
        className="button secondary"
        onClick={() => void toggleCameraFacing()}
        title={facingMode === "user" ? "Đổi sang camera sau" : "Đổi sang camera trước"}
        style={{ padding: "0.45rem 0.75rem", fontSize: "0.82rem" }}
      >
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/></svg>
        <span>{facingMode === "user" ? "Cam trước" : "Cam sau"}</span>
      </button>
      <button
        type="button"
        className="button secondary"
        onClick={() => void toggleFullscreen("both")}
        title={fsMode === "both" ? "Thu nhỏ (Thoát toàn màn hình)" : "Toàn màn hình 2 khung"}
        style={{ padding: "0.45rem 0.75rem", fontSize: "0.82rem" }}
      >
        {fsMode === "both" ? (
          <>
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3"/></svg>
            <span>Thu nhỏ</span>
          </>
        ) : (
          <>
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>
            <span>Toàn màn hình</span>
          </>
        )}
      </button>
      <button
        type="button"
        className={`button ${showOsd ? "secondary" : "ghost"}`}
        onClick={toggleOsd}
        title={showOsd ? "Tắt thông số CCTV OSD trên màn hình" : "Bật thông số CCTV OSD trên màn hình"}
        style={{
          padding: "0.45rem 0.75rem",
          fontSize: "0.82rem",
          borderColor: showOsd ? "rgba(56, 189, 248, 0.4)" : undefined,
          color: showOsd ? "#38bdf8" : undefined,
        }}
      >
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
          <path d="M7 15h4M15 15h2M7 9h2M13 9h4" />
        </svg>
        <span>{showOsd ? "OSD: Bật" : "OSD: Tắt"}</span>
      </button>
    </div>
    {error && <div className="notice error" role="alert">{error}</div>}
    <Notice message={feedbackNotice.message} error={feedbackNotice.error} />
    <div ref={gridRef} className={`realtime-grid ${viewMode !== "both" ? "single-panel" : ""} ${fsMode === "both" ? "is-fullscreen-pseudo" : ""}`}>
      {fsMode !== "none" && (
        <div className="fullscreen-floating-bar">
          <span style={{ fontSize: "0.8rem", color: "var(--text-secondary)", fontWeight: 600 }}>
            {fsMode === "both" ? "Toàn màn hình: Cả 2 khung" : fsMode === "pred" ? "Toàn màn hình: Dự đoán" : "Toàn màn hình: Camera gốc"}
          </span>
          <button type="button" onClick={() => void toggleFullscreen(fsMode)}>
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3"/></svg>
            Thoát toàn màn hình (Esc)
          </button>
        </div>
      )}
      <section
        ref={rawPanelRef}
        className={`realtime-panel ${fsMode === "raw" ? "is-fullscreen-pseudo" : ""}`}
        style={viewMode === "pred" ? { display: "none" } : undefined}
      >
        <div className="realtime-panel-title">
          <h2>Camera gốc</h2>
          <div className="panel-header-actions">
            <span>{facingMode === "user" ? "Trực tiếp (Cam trước)" : "Trực tiếp (Cam sau)"}</span>
            <button
              type="button"
              className="panel-fs-btn"
              onClick={() => void toggleFullscreen("raw")}
              title={fsMode === "raw" ? "Thu nhỏ camera gốc" : "Toàn màn hình camera gốc"}
              aria-label="Toàn màn hình camera gốc"
            >
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                {fsMode === "raw" ? (
                  <path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3"/>
                ) : (
                  <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/>
                )}
              </svg>
            </button>
          </div>
        </div>
        <div className="realtime-screen"><video ref={videoRef} muted playsInline aria-label="Hình ảnh webcam gốc" /></div>
      </section>
      <section
        ref={predPanelRef}
        className={`realtime-panel ${fsMode === "pred" ? "is-fullscreen-pseudo" : ""}`}
        style={viewMode === "raw" ? { display: "none" } : undefined}
      >
        <div className="realtime-panel-title">
          <h2>Kết quả dự đoán</h2>
          <div className="panel-header-actions">
            <span>YOLOv11 Detection</span>
            <button
              type="button"
              className="panel-fs-btn"
              onClick={() => void toggleFullscreen("pred")}
              title={fsMode === "pred" ? "Thu nhỏ luồng dự đoán" : "Toàn màn hình luồng dự đoán"}
              aria-label="Toàn màn hình luồng dự đoán"
            >
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                {fsMode === "pred" ? (
                  <path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3"/>
                ) : (
                  <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/>
                )}
              </svg>
            </button>
          </div>
        </div>
        <div className="realtime-screen"><canvas ref={resultCanvasRef} aria-label="Luồng webcam có box dự đoán" /></div>
      </section>
    </div>
    <div className="realtime-actions">
      <button className="button primary" onClick={() => void start()} disabled={running || starting}>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></svg>
        {starting ? "Đang khởi động..." : running ? "Đang chạy webcam" : "Bật webcam và dự đoán"}
      </button>
      <button className="button secondary" onClick={stop} disabled={!running}>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>
        Dừng
      </button>
    </div>
    <div className="inline-actions">
      <button className="button secondary" disabled={!running || !sessionId} onClick={() => { feedbackNotice.clear(); setFeedbackOpen(true); }}>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg>
        Báo dự đoán sai hoặc bị bỏ sót
      </button>
    </div>
    <p className="small realtime-notification-status">{zaloNotice}</p>
    <p className="small muted realtime-privacy">Trình duyệt cần bạn cấp quyền camera. Khung hình chỉ truyền đến máy chủ để suy luận; hệ thống không lưu video webcam. Ảnh tại thời điểm cảnh báo được lưu làm minh chứng; ảnh gửi kèm phản hồi được lưu để admin rà soát.</p>
    {feedbackOpen && <div className="modal-backdrop" onClick={() => setFeedbackOpen(false)}><section className="modal" onClick={(event) => event.stopPropagation()}><div className="modal-head"><div><p className="eyebrow">Phản hồi webcam</p><h2>Gửi khung hình đang xem</h2></div><button className="text-button" onClick={() => setFeedbackOpen(false)}>Đóng</button></div><Notice message={feedbackNotice.message} error={feedbackNotice.error} /><form className="stack-form" onSubmit={submitRealtimeFeedback}>
      <label>Loại phản hồi<select value={feedbackType} onChange={(event) => setFeedbackType(event.target.value)}><option value="false_positive">Đây không phải lửa/khói</option><option value="false_negative">Mô hình bỏ sót lửa/khói</option><option value="wrong_class">Nhận sai loại</option><option value="wrong_box">Box sai vị trí</option></select></label>
      {(feedbackType === "false_negative" || feedbackType === "wrong_class") && <label>Lớp đúng<select value={expectedClass} onChange={(event) => setExpectedClass(Number(event.target.value) as 0 | 1)}><option value={1}>Lửa</option><option value={0}>Khói</option></select></label>}
      <label>Ghi chú<textarea rows={3} value={feedbackComment} onChange={(event) => setFeedbackComment(event.target.value)} maxLength={1000} /></label>
      <p className="small muted">Ảnh webcam hiện tại sẽ được gửi cùng phản hồi. Admin mô hình sẽ kiểm tra ảnh trước khi dùng làm dữ liệu.</p><button className="button primary" disabled={feedbackBusy}>{feedbackBusy ? "Đang gửi..." : "Gửi phản hồi"}</button>
    </form></section></div>}
    <section className="page-section"><div className="page-header"><div><p className="eyebrow">Lịch sử realtime</p><h2>Các phiên webcam gần đây</h2></div><button className="text-button" onClick={() => void refreshSessions()}>Làm mới</button></div><div className="table-scroll"><table><thead><tr><th>Bắt đầu</th><th>Trạng thái</th><th>Thời lượng</th><th>Khung đã xử lý</th><th>Sự kiện</th><th></th></tr></thead><tbody>{sessions.map((item) => <tr key={item.id}><td>{formatDate(item.started_at)}</td><td>{item.status === "running" ? "Đang chạy" : item.status === "failed" ? "Lỗi" : item.status === "interrupted" ? "Bị gián đoạn" : "Đã dừng"}</td><td>{formatVideoTime(item.duration_ms)}</td><td>{item.frame_count}</td><td>{item.events_count}{item.events?.length > 0 && <details><summary>Xem cảnh báo</summary>{item.events.map((event) => <div key={event.id} className="history-event">{event.evidence_url && <img className="history-evidence" src={event.evidence_url} alt="Ảnh minh chứng webcam" />}<p>{className(event.class_id)} · {formatVideoTime(event.start_ms)}–{formatVideoTime(event.end_ms)} · {Math.round(event.peak_confidence * 100)}%</p><button className="text-button" onClick={() => void reportRealtimeEvent(event.id)}>Báo cảnh báo nhầm</button></div>)}</details>}</td><td>{item.status !== "running" && <button className="text-button danger-text" onClick={() => void deleteRealtimeSession(item.id)}>Xóa</button>}</td></tr>)}{!sessions.length && <tr><td colSpan={6}>Chưa có phiên webcam được lưu.</td></tr>}</tbody></table></div></section>
  </div>;
}

type CameraScanDetection = {
  class_id: number;
  confidence: number;
  xyxy: [number, number, number, number];
};

type CameraScanResult = {
  ok: boolean;
  camera_id: string;
  camera_name: string;
  width: number;
  height: number;
  detections: CameraScanDetection[];
  has_fire: boolean;
  has_smoke: boolean;
  alert_triggered: boolean;
  zalo_delivered: boolean;
  latency_ms: number;
  fetch_ms: number;
  timestamp: string;
};

type CameraTestResult = {
  ok: boolean;
  latency_ms?: number | null;
  resolution?: string;
  message?: string;
  error?: string;
};

function CameraCard({
  camera,
  isScanning,
  onToggleScan,
  onEdit,
  onDelete,
  onRotate,
  onFireStatusChange,
}: {
  camera: CameraItem;
  isScanning: boolean;
  onToggleScan: (id: string) => void;
  onEdit: (camera: CameraItem) => void;
  onDelete: (id: string) => void;
  onRotate: (camera: CameraItem) => Promise<void>;
  onFireStatusChange: (id: string, hasFire: boolean, name: string) => void;
}) {
  const [useProxy, setUseProxy] = useState(false);
  const [streamError, setStreamError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [lastResult, setLastResult] = useState<CameraScanResult | null>(null);
  const [scanError, setScanError] = useState("");
  const [testing, setTesting] = useState(false);
  const [rotating, setRotating] = useState(false);
  const [testResult, setTestResult] = useState<CameraTestResult | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showHud, setShowHud] = useState(true);
  const [streamDims, setStreamDims] = useState<{ w: number; h: number } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const feedContainerRef = useRef<HTMLDivElement | null>(null);
  const isScanningRef = useRef(isScanning);
  const busyRef = useRef(false);
  const rotation = camera.rotation ?? 0;

  useEffect(() => {
    setStreamDims(null);
    setStreamError(false);
    setLastResult(null);
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext("2d");
      if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }, [rotation, camera.stream_url]);

  useEffect(() => {
    function onFsChange() {
      setIsFullscreen(document.fullscreenElement === feedContainerRef.current);
    }
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  function toggleFullscreen() {
    if (!feedContainerRef.current) return;
    if (!document.fullscreenElement) {
      feedContainerRef.current.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  }

  useEffect(() => {
    isScanningRef.current = isScanning;
    if (!isScanning) {
      setLastResult(null);
      setScanError("");
      onFireStatusChange(camera.id, false, camera.name);
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext("2d");
        if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
  }, [isScanning, camera.id, camera.name]);

  function renderBoxes(result: CameraScanResult) {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img) return;

    const rect = img.getBoundingClientRect();
    const containerW = Math.round(rect.width);
    const containerH = Math.round(rect.height);

    if (containerW <= 0 || containerH <= 0) return;

    if (canvas.width !== containerW || canvas.height !== containerH) {
      canvas.width = containerW;
      canvas.height = containerH;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, containerW, containerH);

    // Tính vùng hiển thị thực tế của object-fit: contain để khung dọc/ngang đều vẽ box chính xác
    const srcW = result.width || img.naturalWidth || containerW;
    const srcH = result.height || img.naturalHeight || containerH;
    const srcRatio = srcW / srcH;
    const boxRatio = containerW / containerH;
    let drawW = containerW;
    let drawH = containerH;
    let offsetX = 0;
    let offsetY = 0;
    if (srcRatio > boxRatio) {
      drawH = containerW / srcRatio;
      offsetY = (containerH - drawH) / 2;
    } else {
      drawW = containerH * srcRatio;
      offsetX = (containerW - drawW) / 2;
    }

    const scaleX = drawW / srcW;
    const scaleY = drawH / srcH;

    for (const det of result.detections) {
      const [x1_raw, y1_raw, x2_raw, y2_raw] = det.xyxy;
      const x1 = Math.max(offsetX, offsetX + x1_raw * scaleX);
      const y1 = Math.max(offsetY, offsetY + y1_raw * scaleY);
      const x2 = Math.min(offsetX + drawW, offsetX + x2_raw * scaleX);
      const y2 = Math.min(offsetY + drawH, offsetY + y2_raw * scaleY);
      const w = Math.max(2, x2 - x1);
      const h = Math.max(2, y2 - y1);

      const isFire = det.class_id === 1;
      const color = isFire ? "#ff4a1f" : "#38bdf8";
      const bgFill = isFire ? "rgba(255, 74, 31, 0.18)" : "rgba(56, 189, 248, 0.18)";
      const label = `${isFire ? "Lửa" : "Khói"} ${Math.round(det.confidence * 100)}%`;

      ctx.fillStyle = bgFill;
      ctx.fillRect(x1, y1, w, h);

      ctx.lineWidth = 2.5;
      ctx.strokeStyle = color;
      ctx.strokeRect(x1, y1, w, h);

      const cornerLen = Math.min(14, w * 0.25, h * 0.25);
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(x1, y1 + cornerLen);
      ctx.lineTo(x1, y1);
      ctx.lineTo(x1 + cornerLen, y1);
      ctx.moveTo(x2 - cornerLen, y1);
      ctx.lineTo(x2, y1);
      ctx.lineTo(x2, y1 + cornerLen);
      ctx.moveTo(x1, y2 - cornerLen);
      ctx.lineTo(x1, y2);
      ctx.lineTo(x1 + cornerLen, y2);
      ctx.moveTo(x2 - cornerLen, y2);
      ctx.lineTo(x2, y2);
      ctx.lineTo(x2 - cornerLen, y2);
      ctx.stroke();

      ctx.font = "bold 12px Inter, Arial, sans-serif";
      const textMetrics = ctx.measureText(label);
      const badgeW = textMetrics.width + 12;
      const badgeH = 20;
      const badgeY = Math.max(0, y1 - badgeH - 3);

      ctx.fillStyle = color;
      if (typeof (ctx as any).roundRect === "function") {
        (ctx as any).roundRect(x1, badgeY, badgeW, badgeH, 4);
      } else {
        ctx.rect(x1, badgeY, badgeW, badgeH);
      }
      ctx.fill();

      ctx.fillStyle = "#ffffff";
      ctx.textBaseline = "middle";
      ctx.fillText(label, x1 + 6, badgeY + badgeH / 2);
    }
  }

  useEffect(() => {
    if (!isScanning || !camera.enabled) return;

    let timerId: number | null = null;
    let active = true;

    async function executeScan() {
      if (!active || !isScanningRef.current || busyRef.current) return;
      busyRef.current = true;
      try {
        const result = await api<CameraScanResult>(`/api/cameras/${camera.id}/scan`, { method: "POST" });
        if (!active) return;
        setLastResult(result);
        setScanError("");
        renderBoxes(result);
        onFireStatusChange(camera.id, result.has_fire, camera.name);
      } catch (reason) {
        if (!active) return;
        const msg = reason instanceof Error ? reason.message : "Lỗi quét camera";
        setScanError(msg);
        onFireStatusChange(camera.id, false, camera.name);
      } finally {
        busyRef.current = false;
        if (active && isScanningRef.current) {
          timerId = window.setTimeout(executeScan, 650);
        }
      }
    }

    void executeScan();

    return () => {
      active = false;
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, [isScanning, camera.id, camera.enabled, camera.name]);

  async function handleTestConnection() {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await api<CameraTestResult>(`/api/cameras/${camera.id}/test`, { method: "POST" });
      setTestResult(res);
    } catch (err) {
      setTestResult({ ok: false, error: err instanceof Error ? err.message : "Lỗi kết nối" });
    } finally {
      setTesting(false);
    }
  }

  const effectiveUseProxy = useProxy || rotation !== 0;
  const streamSrc = effectiveUseProxy
    ? `/api/cameras/${camera.id}/stream?r=${rotation}&_k=${reloadKey}`
    : `${camera.stream_url}`;

  const feedAspectRatio = lastResult?.width && lastResult?.height
    ? `${lastResult.width} / ${lastResult.height}`
    : streamDims
      ? `${streamDims.w} / ${streamDims.h}`
      : rotation === 90 || rotation === 270
        ? "9 / 16"
        : "16 / 9";

  async function handleQuickRotate() {
    if (rotating) return;
    setRotating(true);
    try {
      await onRotate(camera);
    } finally {
      setRotating(false);
    }
  }

  const hasFire = Boolean(lastResult?.has_fire);
  const hasSmoke = Boolean(lastResult?.has_smoke);

  return (
    <div className={`camera-card ${hasFire ? "alert-fire" : hasSmoke ? "alert-smoke" : ""}`}>
      <div className="camera-card-header">
        <div className="camera-card-title">
          <div className="camera-name-row">
            <span className={`camera-status-dot ${isScanning ? "scanning" : camera.enabled ? "online" : "disabled"}`} />
            <h3>{camera.name}</h3>
          </div>
          <span className="camera-location-badge">
            <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
            {camera.location || "Chưa đặt vị trí"}
          </span>
        </div>

        <div className="camera-card-top-actions">
          <button
            type="button"
            className={`card-action-icon-btn ${rotation !== 0 ? "active" : ""}`}
            onClick={handleQuickRotate}
            disabled={rotating}
            title={`Xoay khung hình 90° (hiện tại: ${rotation}°)`}
            aria-label={`Xoay khung hình 90° (hiện tại: ${rotation}°)`}
          >
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="23 4 23 10 17 10" />
              <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
            </svg>
          </button>
          <button
            type="button"
            className={`card-action-icon-btn ${showHud ? "active" : ""}`}
            onClick={() => setShowHud(!showHud)}
            title={showHud ? "Ẩn chỉ số OSD Telemetry" : "Hiện chỉ số OSD Telemetry"}
          >
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
              <line x1="8" y1="21" x2="16" y2="21" />
              <line x1="12" y1="17" x2="12" y2="21" />
            </svg>
          </button>
          <button
            type="button"
            className="card-action-icon-btn"
            onClick={toggleFullscreen}
            title={isFullscreen ? "Thoát toàn màn hình (ESC)" : "Xem toàn màn hình"}
          >
            {isFullscreen ? (
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
              </svg>
            )}
          </button>
          <button
            type="button"
            className="card-action-icon-btn"
            onClick={handleTestConnection}
            title="Kiểm tra kết nối và độ trễ"
            disabled={testing}
          >
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12.55a11 11 0 0 1 14.08 0" />
              <path d="M1.42 9a16 16 0 0 1 21.16 0" />
              <path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
              <line x1="12" y1="20" x2="12.01" y2="20" />
            </svg>
          </button>
          <button
            type="button"
            className="card-action-icon-btn"
            onClick={() => onEdit(camera)}
            title="Chỉnh sửa camera"
          >
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
            </svg>
          </button>
          <button
            type="button"
            className="card-action-icon-btn danger"
            onClick={() => onDelete(camera.id)}
            title="Xóa camera này"
          >
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="3 6 5 6 21 6" />
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
            </svg>
          </button>
        </div>
      </div>

      {hasFire && (
        <div className="camera-detection-banner fire">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
            <path d="M12 2c1.1 0 2 .9 2 2v1.1C17.6 6.3 20 9.9 20 14c0 4.4-3.6 8-8 8s-8-3.6-8-8c0-4.1 2.4-7.7 6-8.9V4c0-1.1.9-2 2-2z"/>
          </svg>
          <strong>CẢNH BÁO: PHÁT HIỆN LỬA!</strong>
          {lastResult?.zalo_delivered && <span className="zalo-tag">Đã báo Zalo</span>}
        </div>
      )}
      {!hasFire && hasSmoke && (
        <div className="camera-detection-banner smoke">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M23 12a11 11 0 1 1-22 0 11 11 0 0 1 22 0Z"/>
            <circle cx="12" cy="12" r="3"/>
          </svg>
          <strong>CẢNH BÁO: PHÁT HIỆN KHÓI!</strong>
          {lastResult?.zalo_delivered && <span className="zalo-tag">Đã báo Zalo</span>}
        </div>
      )}

      <div
        ref={feedContainerRef}
        className={`camera-feed-container ${isFullscreen ? "is-fullscreen" : ""}`}
        style={isFullscreen ? undefined : { aspectRatio: feedAspectRatio }}
      >
        {!streamError ? (
          <img
            key={`${streamSrc}-${reloadKey}`}
            ref={imgRef}
            src={streamSrc}
            alt={`Luồng trực tiếp ${camera.name}`}
            className="camera-video-stream"
            crossOrigin="anonymous"
            onLoad={(e) => {
              const el = e.currentTarget;
              if (el.naturalWidth > 0 && el.naturalHeight > 0) {
                setStreamDims((prev) =>
                  prev && prev.w === el.naturalWidth && prev.h === el.naturalHeight
                    ? prev
                    : { w: el.naturalWidth, h: el.naturalHeight }
                );
              }
            }}
            onError={() => {
              if (!effectiveUseProxy) {
                setUseProxy(true);
              } else {
                setStreamError(true);
              }
            }}
          />
        ) : (
          <div className="camera-stream-error">
            <svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="currentColor" strokeWidth="1.5">
              <line x1="1" y1="1" x2="23" y2="23" />
              <path d="M21 21H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h3m3-3h6l2 3h4a2 2 0 0 1 2 2v9.34m-7.72-2.06a4 4 0 1 1-5.56-5.56" />
            </svg>
            <p className="error-title">Mất kết nối tới luồng camera</p>
            <p className="error-desc">Kiểm tra app IP Webcam trên điện thoại đang mở và cùng mạng Wi-Fi.</p>
            <button
              type="button"
              className="button secondary small-btn"
              onClick={() => {
                setStreamError(false);
                setReloadKey((k) => k + 1);
              }}
            >
              Thử kết nối lại
            </button>
          </div>
        )}

        <canvas ref={canvasRef} className="camera-canvas-overlay" />

        {showHud && (
          <div className="camera-hud-overlay">
            <div className="hud-badge live">
              <span className="hud-dot" />
              <span>CCTV LIVE</span>
            </div>
            {isScanning && (
              <div className={`hud-badge ${hasFire ? "hud-fire" : hasSmoke ? "hud-smoke" : "hud-safe"}`}>
                {hasFire ? "CẢNH BÁO LỬA" : hasSmoke ? "CẢNH BÁO KHÓI" : "AI GIÁM SÁT AN TOÀN"}
              </div>
            )}
            {lastResult && isScanning && (
              <div className="hud-badge telemetry">
                <span>Trễ AI: {lastResult.latency_ms}ms</span>
                <span>{lastResult.width}×{lastResult.height}</span>
              </div>
            )}
          </div>
        )}

        {showHud && (
          <div className="camera-osd-telemetry">
            <div className="osd-line"><span>MODEL:</span> <strong>YOLOv11n Fire/Smoke</strong></div>
            <div className="osd-line"><span>CONF:</span> <strong>≥0.35 (IoU 0.50)</strong></div>
            {lastResult && (
              <>
                <div className="osd-line"><span>LATENCY:</span> <strong>{lastResult.latency_ms} ms</strong></div>
                <div className="osd-line">
                  <span>PHÁT HIỆN:</span> <strong>{lastResult.detections.length} mục (Lửa: {lastResult.detections.filter(d => d.class_id === 1).length}, Khói: {lastResult.detections.filter(d => d.class_id === 0).length})</strong>
                </div>
              </>
            )}
          </div>
        )}

        {isFullscreen && (
          <button
            type="button"
            className="hud-fs-exit-btn"
            onClick={toggleFullscreen}
            title="Thoát toàn màn hình (phím ESC)"
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
            <span>Thoát toàn màn hình</span>
          </button>
        )}
      </div>

      {testResult && (
        <div className={`camera-test-badge ${testResult.ok ? "success" : "error"}`}>
          {testResult.ok ? (
            <span>Kết nối tốt ({testResult.latency_ms} ms, {testResult.resolution})</span>
          ) : (
            <span>{testResult.error || "Không thể kết nối tới IP này"}</span>
          )}
          <button type="button" className="close-test-btn" onClick={() => setTestResult(null)}>×</button>
        </div>
      )}

      {scanError && isScanning && (
        <div className="camera-scan-error-badge">
          <span>{scanError}</span>
        </div>
      )}

      <div className="camera-card-footer">
        <div className="footer-left">
          <span className="camera-url-hint" title={camera.stream_url}>
            {camera.stream_url.replace(/^https?:\/\//, "")}
          </span>
          {effectiveUseProxy && <span className="proxy-tag" title="Đang truyền qua máy chủ FLARE Proxy">Proxy</span>}
          {rotation !== 0 && <span className="proxy-tag" title="Góc xoay khung hình đang bật">{rotation}°</span>}
        </div>
        <div className="footer-right">
          <button
            type="button"
            className={`button ${isScanning ? "secondary" : "primary"} small-btn`}
            onClick={() => onToggleScan(camera.id)}
            disabled={!camera.enabled}
          >
            {isScanning ? (
              <>
                <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
                  <rect x="6" y="4" width="4" height="16" rx="1" />
                  <rect x="14" y="4" width="4" height="16" rx="1" />
                </svg>
                <span>Dừng quét AI</span>
              </>
            ) : (
              <>
                <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
                  <polygon points="5 3 19 12 5 21 5 3" />
                </svg>
                <span>Bật quét AI</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

function CameraModal({
  camera,
  onClose,
  onSave,
  prefill,
}: {
  camera: CameraItem | null;
  onClose: () => void;
  onSave: (data: { name: string; location: string; stream_url: string; enabled: boolean; rotation: number }) => Promise<void>;
  prefill?: { name?: string; location?: string; stream_url?: string } | null;
}) {
  const isEditing = Boolean(camera && camera.id);
  const [name, setName] = useState(camera?.name || prefill?.name || "");
  const [location, setLocation] = useState(camera?.location || prefill?.location || "");
  const [streamUrl, setStreamUrl] = useState(camera?.stream_url || prefill?.stream_url || "");
  const [enabled, setEnabled] = useState(camera?.enabled ?? true);
  const [rotation, setRotation] = useState<number>(camera?.rotation ?? 0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const namePresets = ["Camera Phòng khách", "Camera Hầm gửi xe", "Camera Khu vực Bếp", "Camera Kho hàng", "Camera Sân thượng"];
  const locationPresets = ["Tầng trệt - Cửa chính", "Tầng 1 - Phòng khách", "Bãi xe B1", "Khu chế biến Bếp", "Hành lang thoát hiểm"];

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!name.trim()) {
      setError("Vui lòng nhập tên camera.");
      return;
    }
    if (!streamUrl.trim()) {
      setError("Vui lòng nhập địa chỉ IP hoặc Stream URL.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await onSave({
        name: name.trim(),
        location: location.trim(),
        stream_url: streamUrl.trim(),
        enabled,
        rotation,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lỗi lưu camera");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <section className="modal camera-form-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <p className="eyebrow">Quản lý thiết bị</p>
            <h2>{isEditing ? `Chỉnh sửa: ${camera?.name}` : "Thêm camera giám sát mới"}</h2>
          </div>
          <button type="button" className="text-button" onClick={onClose}>
            Đóng
          </button>
        </div>

        {error && <div className="notice error">{error}</div>}

        <form className="stack-form" onSubmit={handleSubmit}>
          <label>
            Tên camera <span className="req">*</span>
            <input
              type="text"
              placeholder="vd: Camera Phòng khách, Hầm giữ xe..."
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={100}
              required
            />
          </label>
          <div className="modal-presets-row">
            <span className="preset-label">Gợi ý tên:</span>
            {namePresets.map((preset) => (
              <button
                key={preset}
                type="button"
                className="preset-chip"
                onClick={() => setName(preset)}
              >
                {preset}
              </button>
            ))}
          </div>

          <label>
            Vị trí lắp đặt
            <input
              type="text"
              placeholder="vd: Tầng 1, Tầng hầm B1, Kho nguyên liệu..."
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              maxLength={150}
            />
          </label>
          <div className="modal-presets-row">
            <span className="preset-label">Gợi ý vị trí:</span>
            {locationPresets.map((preset) => (
              <button
                key={preset}
                type="button"
                className="preset-chip"
                onClick={() => setLocation(preset)}
              >
                {preset}
              </button>
            ))}
          </div>

          <label>
            Địa chỉ IP hoặc Stream URL <span className="req">*</span>
            <input
              type="text"
              placeholder="vd: http://192.168.1.100:8080"
              value={streamUrl}
              onChange={(e) => setStreamUrl(e.target.value)}
              maxLength={255}
              required
            />
          </label>
          <p className="small muted">
            Nhập địa chỉ IPv4 hiển thị trên ứng dụng <strong>IP Webcam</strong> (ví dụ: <code>http://192.168.1.100:8080</code>) hoặc URL RTSP/HTTP của camera. Thiết bị camera và máy tính cần kết nối chung một mạng Wi-Fi hoặc mạng nội bộ (LAN). Hệ thống sẽ tự động liên kết luồng trực tiếp và chụp ảnh phục vụ nhận diện AI.
          </p>

          <div className="field-block">
            <span className="field-label">Góc xoay khung hình</span>
            <div className="rotation-pill-group" role="group" aria-label="Góc xoay khung hình">
              {[
                { val: 0, label: "0° (Gốc)" },
                { val: 90, label: "90° (Đứng)" },
                { val: 180, label: "180° (Lật)" },
                { val: 270, label: "270° (Đứng)" },
              ].map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  className={`rotation-pill-btn ${rotation === opt.val ? "active" : ""}`}
                  onClick={() => setRotation(opt.val)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <p className="small muted">
              Chọn 90° hoặc 270° nếu đặt điện thoại quay dọc nhưng luồng hiển thị bị nằm ngang.
            </p>
          </div>

          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
            />
            <span>Kích hoạt camera này để sẵn sàng phân tích AI</span>
          </label>

          <div className="modal-actions-bar">
            <button type="button" className="button secondary" onClick={onClose} disabled={saving}>
              Hủy
            </button>
            <button type="submit" className="button primary" disabled={saving}>
              {saving ? "Đang lưu..." : isEditing ? "Cập nhật camera" : "Tạo camera mới"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

function CamerasView() {
  const [cameras, setCameras] = useState<CameraItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [scanningMap, setScanningMap] = useState<Record<string, boolean>>({});
  const [fireMap, setFireMap] = useState<Record<string, { hasFire: boolean; name: string }>>({});
  const [isMuted, setIsMuted] = useState(false);
  const [modalCamera, setModalCamera] = useState<CameraItem | null | "new">(null);
  const [cameraPrefill, setCameraPrefill] = useState<{ name?: string; location?: string; stream_url?: string } | null>(null);
  const notice = useMessage();

  useEffect(() => {
    // Kiểm tra và mở modal thêm camera nếu có lệnh tương tác từ Flare AI
    const pending = (window as any).__flarePendingCamera;
    if (pending) {
      delete (window as any).__flarePendingCamera;
      setCameraPrefill(pending);
      setModalCamera("new");
    }

    const handleCameraOpen = (e: Event) => {
      const detail = (e as CustomEvent).detail || {};
      setCameraPrefill(detail);
      setModalCamera("new");
    };

    window.addEventListener("flare-camera-modal-open", handleCameraOpen);
    return () => {
      window.removeEventListener("flare-camera-modal-open", handleCameraOpen);
    };
  }, []);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const alarmIntervalRef = useRef<number | null>(null);

  const activeFireList = Object.entries(fireMap)
    .filter(([_, val]) => val.hasFire)
    .map(([id, val]) => ({ id, name: val.name }));
  const hasActiveFire = activeFireList.length > 0;

  useEffect(() => {
    if (hasActiveFire && !isMuted) {
      if (!alarmIntervalRef.current) {
        const playTone = () => {
          try {
            const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
            if (!AudioCtx) return;
            if (!audioCtxRef.current) {
              audioCtxRef.current = new AudioCtx();
            }
            const ctx = audioCtxRef.current;
            if (ctx.state === "suspended") void ctx.resume();

            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = "sawtooth";
            gain.gain.setValueAtTime(0.12, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);

            osc.frequency.setValueAtTime(800, ctx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(1400, ctx.currentTime + 0.22);
            osc.frequency.exponentialRampToValueAtTime(800, ctx.currentTime + 0.45);

            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start();
            osc.stop(ctx.currentTime + 0.45);
          } catch {}
        };

        playTone();
        alarmIntervalRef.current = window.setInterval(playTone, 500);
      }
    } else {
      if (alarmIntervalRef.current) {
        window.clearInterval(alarmIntervalRef.current);
        alarmIntervalRef.current = null;
      }
    }

    return () => {
      if (alarmIntervalRef.current) {
        window.clearInterval(alarmIntervalRef.current);
        alarmIntervalRef.current = null;
      }
    };
  }, [hasActiveFire, isMuted]);

  async function refreshCameras() {
    try {
      const list = await api<CameraItem[]>("/api/cameras");
      setCameras(list);
    } catch (err) {
      notice.fail(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refreshCameras();
  }, []);

  function handleToggleScan(id: string) {
    setScanningMap((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  }

  function handleStartAll() {
    const next: Record<string, boolean> = {};
    for (const c of cameras) {
      if (c.enabled) next[c.id] = true;
    }
    setScanningMap(next);
  }

  function handleStopAll() {
    setScanningMap({});
    setFireMap({});
  }

  function handleFireStatusChange(id: string, hasFire: boolean, name: string) {
    setFireMap((prev) => {
      if (prev[id]?.hasFire === hasFire && prev[id]?.name === name) return prev;
      return {
        ...prev,
        [id]: { hasFire, name },
      };
    });
  }

  async function handleDeleteCamera(id: string) {
    const cam = cameras.find((c) => c.id === id);
    if (!window.confirm(`Xóa camera "${cam?.name || id}" khỏi hệ thống giám sát?`)) return;
    try {
      await api(`/api/cameras/${id}`, { method: "DELETE" });
      setCameras((prev) => prev.filter((c) => c.id !== id));
      setScanningMap((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      setFireMap((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      notice.success("Đã xóa camera thành công.");
    } catch (err) {
      notice.fail(err);
    }
  }

  async function handleSaveCamera(data: { name: string; location: string; stream_url: string; enabled: boolean; rotation: number }) {
    if (modalCamera && modalCamera !== "new") {
      const updated = await api<CameraItem>(`/api/cameras/${modalCamera.id}`, json("PATCH", data));
      setCameras((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      notice.success(`Đã cập nhật camera "${updated.name}".`);
    } else {
      const created = await api<CameraItem>("/api/cameras", json("POST", data));
      setCameras((prev) => [created, ...prev]);
      notice.success(`Đã thêm camera "${created.name}".`);
    }
  }

  async function handleRotateCamera(cam: CameraItem) {
    const nextRotation = ((cam.rotation ?? 0) + 90) % 360;
    try {
      const updated = await api<CameraItem>(`/api/cameras/${cam.id}`, json("PATCH", { rotation: nextRotation }));
      setCameras((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    } catch (err) {
      notice.fail(err);
    }
  }

  const activeScanningCount = Object.values(scanningMap).filter(Boolean).length;

  return (
    <div className="page cameras-view-page">
      <div className="page-header">
        <div>
          <p className="eyebrow">Không gian người dùng</p>
          <h1>Camera giám sát (CCTV / IP Camera)</h1>
          <p className="muted">
            Kết nối điện thoại Android chạy IP Webcam hoặc camera an ninh để giám sát đa góc. Hệ thống tự động suy luận YOLOv11 và gửi tin nhắn cảnh báo vị trí chính xác qua Bot Zalo.
          </p>
        </div>
        <div className="cameras-header-controls">
          <button
            type="button"
            className={`button ${isMuted ? "secondary" : "danger-subtle"} small-btn`}
            onClick={() => setIsMuted((m) => !m)}
            title={isMuted ? "Bật âm thanh còi báo động" : "Tắt âm thanh còi báo động"}
          >
            {isMuted ? (
              <>
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="1" y1="1" x2="23" y2="23" />
                  <path d="M9 9v3a3 3 0 0 0 5.12 2.12M15 9.34V4a3 3 0 0 0-5.94-.6" />
                  <path d="M17 16.95A7 7 0 0 1 5 12v-2m14 0v2a7 7 0 0 1-.11 1.23" />
                  <line x1="12" y1="19" x2="12" y2="23" />
                  <line x1="8" y1="23" x2="16" y2="23" />
                </svg>
                <span>Còi: Đã tắt</span>
              </>
            ) : (
              <>
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                  <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07" />
                </svg>
                <span>Còi: Sẵn sàng</span>
              </>
            )}
          </button>
          <button
            type="button"
            className="button primary"
            onClick={() => setModalCamera("new")}
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            <span>Thêm camera mới</span>
          </button>
        </div>
      </div>

      <Notice message={notice.message} error={notice.error} />

      {hasActiveFire && (
        <div className="camera-global-fire-alert" role="alert">
          <div className="alert-left">
            <span className="alarm-flashing-icon">
              <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
                <path d="M12 2c1.1 0 2 .9 2 2v1.1C17.6 6.3 20 9.9 20 14c0 4.4-3.6 8-8 8s-8-3.6-8-8c0-4.1 2.4-7.7 6-8.9V4c0-1.1.9-2 2-2z"/>
              </svg>
            </span>
            <div>
              <h3>BÁO ĐỘNG HỎA HOẠN: PHÁT HIỆN LỬA!</h3>
              <p>
                Phát hiện ngọn lửa tại: <strong>{activeFireList.map((f) => f.name).join(", ")}</strong>. Đang kích hoạt còi báo và tự động gửi tin nhắn vị trí qua Bot Zalo!
              </p>
            </div>
          </div>
          <div className="alert-right">
            <button
              type="button"
              className="button danger-btn"
              onClick={() => setIsMuted((m) => !m)}
            >
              {isMuted ? "Bật lại còi báo" : "Tắt còi báo"}
            </button>
          </div>
        </div>
      )}

      <div className="cameras-stats-bar">
        <div className="stats-group">
          <div className="stat-pill">
            <span className="stat-label">Tổng camera:</span>
            <strong>{cameras.length}</strong>
          </div>
          <div className="stat-pill">
            <span className="stat-label">Đang quét AI:</span>
            <strong className={activeScanningCount > 0 ? "highlight-active" : ""}>
              {activeScanningCount}
            </strong>
          </div>
          <div className="stat-pill">
            <span className="stat-label">Trạng thái:</span>
            <span className={`status-pill ${hasActiveFire ? "danger" : "safe"}`}>
              {hasActiveFire ? "Có nguy cơ cháy!" : "Hệ thống an toàn"}
            </span>
          </div>
        </div>

        {cameras.length > 0 && (
          <div className="bulk-actions">
            <button
              type="button"
              className="button secondary small-btn"
              onClick={handleStartAll}
              disabled={activeScanningCount === cameras.filter((c) => c.enabled).length}
            >
              Quét tất cả
            </button>
            <button
              type="button"
              className="button secondary small-btn"
              onClick={handleStopAll}
              disabled={activeScanningCount === 0}
            >
              Dừng tất cả
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <div className="cameras-loading">
          <div className="pulse-spinner" />
          <p>Đang tải danh sách camera giám sát...</p>
        </div>
      ) : cameras.length === 0 ? (
        <div className="cameras-empty-guide">
          <div className="empty-guide-icon">
            <svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
              <line x1="8" y1="21" x2="16" y2="21" />
              <line x1="12" y1="17" x2="12" y2="21" />
              <path d="M12 7v4" />
              <circle cx="12" cy="13" r="0.5" fill="currentColor" />
            </svg>
          </div>
          <h2>Hỗ trợ cả Camera IP / CCTV lẫn Điện thoại làm camera</h2>
          <p className="empty-guide-sub">
            Hệ thống FLARE cho phép giám sát thông qua Camera IP chuyên dụng có sẵn hoặc tận dụng điện thoại Android làm mắt đọc AI:
          </p>

          <div className="guide-steps-grid">
            <div className="guide-step-card">
              <span className="step-badge">1</span>
              <h4>Cách 1: Camera IP / CCTV</h4>
              <p>Lấy địa chỉ IP hoặc Stream URL (RTSP / HTTP) trong trang quản trị hoặc ứng dụng của camera trong mạng LAN (ví dụ: <code>http://192.168.1.100:8080</code>).</p>
            </div>
            <div className="guide-step-card">
              <span className="step-badge">2</span>
              <h4>Cách 2: Điện thoại làm camera</h4>
              <p>Mở ứng dụng <strong>IP Webcam</strong> trên Android, kéo xuống chọn <strong>Start server</strong> để lấy địa chỉ IPv4 hiển thị trên màn hình.</p>
            </div>
            <div className="guide-step-card">
              <span className="step-badge">3</span>
              <h4>Kết nối vào FLARE</h4>
              <p>Bấm nút <strong>"+ Thêm camera mới"</strong> bên dưới, dán địa chỉ IP/URL và đặt tên khu vực để hệ thống tự động quét AI.</p>
            </div>
          </div>

          <button
            type="button"
            className="button primary large-btn"
            onClick={() => setModalCamera("new")}
          >
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            <span>Thêm camera đầu tiên</span>
          </button>
        </div>
      ) : (
        <div className="cameras-grid">
          {cameras.map((camera) => (
            <CameraCard
              key={camera.id}
              camera={camera}
              isScanning={Boolean(scanningMap[camera.id])}
              onToggleScan={handleToggleScan}
              onEdit={(cam) => setModalCamera(cam)}
              onDelete={handleDeleteCamera}
              onRotate={handleRotateCamera}
              onFireStatusChange={handleFireStatusChange}
            />
          ))}
        </div>
      )}

      {modalCamera && (
        <CameraModal
          camera={modalCamera === "new" ? null : modalCamera}
          prefill={cameraPrefill}
          onClose={() => {
            setModalCamera(null);
            setCameraPrefill(null);
          }}
          onSave={handleSaveCamera}
        />
      )}
    </div>
  );
}

function ProfileView() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [zaloToken, setZaloToken] = useState("");
  const [guideOpen, setGuideOpen] = useState(false);
  const [cameras, setCameras] = useState<CameraItem[]>([]);
  const [revealedIps, setRevealedIps] = useState<Record<string, boolean>>({});
  const [modalCamera, setModalCamera] = useState<CameraItem | "new" | null>(null);
  const [cameraPrefill, setCameraPrefill] = useState<{ name?: string; location?: string; stream_url?: string } | null>(null);
  const [testingCamId, setTestingCamId] = useState<string | null>(null);
  const [testResults, setTestResults] = useState<Record<string, CameraTestResult>>({});
  const notice = useMessage();

  async function refresh() {
    try {
      const [profVal, camList] = await Promise.all([
        api<Profile>("/api/me/profile"),
        api<CameraItem[]>("/api/cameras"),
      ]);
      setProfile(profVal);
      setFullName(profVal.full_name || "");
      setPhone(profVal.phone || "");
      setAddress(profVal.address || "");
      setCameras(camList);
    } catch (reason) {
      notice.fail(reason);
    }
  }
  useEffect(() => { void refresh(); }, []);

  async function saveProfile(event: React.FormEvent) {
    event.preventDefault();
    try {
      await api("/api/me/profile", json("PATCH", { full_name: fullName, phone, address }));
      notice.success("Đã cập nhật thông tin cá nhân.");
      await refresh();
    } catch (reason) { notice.fail(reason); }
  }

  async function connectZalo(event: React.FormEvent) {
    event.preventDefault();
    try {
      await api("/api/me/zalo/connect", json("POST", { bot_token: zaloToken }));
      setZaloToken("");
      notice.success("Đã kết nối bot Zalo và gửi tin thử thành công.");
      await refresh();
    } catch (reason) { notice.fail(reason); }
  }

  async function testZalo() {
    try {
      await api("/api/me/zalo/test", { method: "POST" });
      notice.success("Đã gửi tin thử qua Zalo.");
      await refresh();
    } catch (reason) { notice.fail(reason); }
  }

  async function deleteZalo() {
    try {
      await api("/api/me/zalo", { method: "DELETE" });
      notice.success("Đã ngắt kết nối bot Zalo.");
      await refresh();
    } catch (reason) { notice.fail(reason); }
  }

  function maskUrl(url: string) {
    return url.replace(/(\d{1,3}\.\d{1,3}\.)\d{1,3}\.\d{1,3}/, "$1***.***");
  }

  function toggleReveal(id: string) {
    setRevealedIps((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  async function handleTestCamera(camId: string) {
    setTestingCamId(camId);
    try {
      const res = await api<CameraTestResult>(`/api/cameras/${camId}/test`, { method: "POST" });
      setTestResults((prev) => ({ ...prev, [camId]: res }));
    } catch (err) {
      setTestResults((prev) => ({
        ...prev,
        [camId]: { ok: false, error: err instanceof Error ? err.message : "Lỗi kết nối" },
      }));
    } finally {
      setTestingCamId(null);
    }
  }

  async function handleDeleteCamera(camId: string, name: string) {
    if (!window.confirm(`Bạn có chắc muốn xóa camera "${name}" khỏi tài khoản?`)) return;
    try {
      await api(`/api/cameras/${camId}`, { method: "DELETE" });
      notice.success(`Đã xóa camera "${name}".`);
      await refresh();
    } catch (reason) {
      notice.fail(reason);
    }
  }

  async function handleSaveCamera(data: { name: string; location: string; stream_url: string; enabled: boolean }) {
    if (modalCamera && modalCamera !== "new") {
      await api(`/api/cameras/${modalCamera.id}`, json("PATCH", data));
      notice.success("Đã cập nhật cấu hình camera.");
    } else {
      await api("/api/cameras", json("POST", data));
      notice.success("Đã thêm camera mới vào tài khoản.");
    }
    await refresh();
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <p className="eyebrow">Quản lý tài khoản</p>
          <h1>Hồ sơ và thiết bị cá nhân</h1>
          <p className="muted">Quản lý thông tin liên hệ, kết nối Bot Zalo và các camera giám sát đã liên kết.</p>
        </div>
      </div>
      <Notice message={notice.message} error={notice.error} />

      <div className="profile-layout">
        <section>
          <h2>Thông tin cá nhân</h2>
          <form className="stack-form" onSubmit={saveProfile}>
            <label>Họ tên<input value={fullName} onChange={(event) => setFullName(event.target.value)} maxLength={120} /></label>
            <label>Số điện thoại<input value={phone} onChange={(event) => setPhone(event.target.value)} maxLength={30} /></label>
            <label>Địa chỉ<textarea value={address} onChange={(event) => setAddress(event.target.value)} maxLength={300} rows={3} /></label>
            <button className="button primary">Lưu thông tin</button>
          </form>
        </section>

        <section>
          <div className="split-title">
            <h2>Thông báo Zalo</h2>
            <span className={`status ${profile?.zalo_status || "unconfigured"}`}>
              {profile?.zalo_status === "verified" ? "Đã xác minh" : profile?.zalo_status === "saved" ? "Chưa xác minh" : "Chưa cấu hình"}
            </span>
          </div>
          <p className="muted">Kết nối bot để nhận cảnh báo từ video tải lên, webcam và camera giám sát trực tiếp.</p>
          <form className="stack-form" onSubmit={connectZalo}>
            <label>Bot Token<input type="password" value={zaloToken} onChange={(event) => setZaloToken(event.target.value)} autoComplete="off" required placeholder="Dán Bot Token tại đây" /></label>
            <p className="small muted">Bạn đã nhắn cho bot rồi. Backend sẽ tự lấy mã cuộc trò chuyện, gửi tin thử và lưu token đã mã hóa.</p>
            <button className="button secondary">Kết nối bot Zalo</button>
          </form>
          {profile?.zalo_status !== "unconfigured" && (
            <div className="inline-actions">
              <button className="text-button" onClick={testZalo}>Gửi tin thử</button>
              <button className="text-button danger-text" onClick={deleteZalo}>Ngắt kết nối</button>
            </div>
          )}
          <button className="text-button guide-toggle" onClick={() => setGuideOpen(!guideOpen)}>
            {guideOpen ? "Ẩn hướng dẫn Zalo" : "Xem hướng dẫn kết nối bot"}
          </button>
          {guideOpen && (
            <div className="guide">
              <h3>Kết nối bot Zalo</h3>
              <ol>
                <li>Mở cuộc trò chuyện với bot trong Zalo và gửi <code>/start</code> hoặc một tin nhắn.</li>
                <li>Dán Bot Token vào ô trên. Không gửi token qua chat hoặc chia sẻ cho người khác.</li>
                <li>Nhấn “Kết nối bot Zalo”. Hệ thống tự lấy mã cuộc trò chuyện và gửi tin thử.</li>
                <li>Khi trạng thái là “Đã xác minh”, cảnh báo video và camera sẽ gửi đến cuộc trò chuyện này.</li>
              </ol>
            </div>
          )}
        </section>
      </div>

      <section className="profile-cameras-card">
        <div className="split-title">
          <div>
            <h2>Thiết bị & Camera giám sát đã lưu</h2>
            <p className="muted">
              Danh sách camera/điện thoại bạn đã cấu hình. Địa chỉ IP được ẩn bảo mật; bạn có thể sửa, xóa hoặc kiểm tra ping tại đây. Khi chuyển sang tab <strong>Camera giám sát</strong>, các thiết bị này sẽ sẵn sàng để quét AI ngay mà không cần cấu hình lại.
            </p>
          </div>
          <button type="button" className="button primary small-btn" onClick={() => setModalCamera("new")}>
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            <span>+ Thêm camera</span>
          </button>
        </div>

        {cameras.length === 0 ? (
          <div className="profile-empty-cam">
            <svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="currentColor" strokeWidth="1.5">
              <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
              <line x1="8" y1="21" x2="16" y2="21" />
              <line x1="12" y1="17" x2="12" y2="21" />
            </svg>
            <p>Chưa có camera nào được lưu trong hồ sơ cá nhân.</p>
            <button type="button" className="button secondary small-btn" onClick={() => setModalCamera("new")}>
              Thêm camera đầu tiên
            </button>
          </div>
        ) : (
          <div className="table-scroll">
            <table className="profile-cameras-table">
              <thead>
                <tr>
                  <th>Tên camera</th>
                  <th>Vị trí</th>
                  <th>Địa chỉ IP / Stream</th>
                  <th>Trạng thái</th>
                  <th style={{ textAlign: "right" }}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {cameras.map((cam) => {
                  const isRevealed = Boolean(revealedIps[cam.id]);
                  const tResult = testResults[cam.id];
                  const isTesting = testingCamId === cam.id;
                  return (
                    <tr key={cam.id}>
                      <td>
                        <strong>{cam.name}</strong>
                      </td>
                      <td>{cam.location || <span className="muted">Chưa đặt</span>}</td>
                      <td>
                        <div className="profile-camera-url-cell">
                          <code>{isRevealed ? cam.stream_url : maskUrl(cam.stream_url)}</code>
                          <button
                            type="button"
                            className="eye-btn"
                            onClick={() => toggleReveal(cam.id)}
                            title={isRevealed ? "Ẩn địa chỉ IP" : "Hiện địa chỉ IP"}
                          >
                            {isRevealed ? (
                              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                                <line x1="1" y1="1" x2="23" y2="23" />
                              </svg>
                            ) : (
                              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                                <circle cx="12" cy="12" r="3" />
                              </svg>
                            )}
                          </button>
                        </div>
                      </td>
                      <td>
                        <span className={`status ${cam.enabled ? "ready" : "failed"}`}>
                          {cam.enabled ? "Sẵn sàng" : "Tạm dừng"}
                        </span>
                      </td>
                      <td>
                        <div className="row-actions" style={{ justifyContent: "flex-end" }}>
                          <button
                            type="button"
                            className="text-button"
                            onClick={() => handleTestCamera(cam.id)}
                            disabled={isTesting}
                            title="Kiểm tra ping kết nối mạng"
                          >
                            {isTesting ? "Đang ping..." : "Kiểm tra"}
                          </button>
                          <button
                            type="button"
                            className="text-button"
                            onClick={() => setModalCamera(cam)}
                            title="Chỉnh sửa cấu hình"
                          >
                            Sửa
                          </button>
                          <button
                            type="button"
                            className="text-button danger-text"
                            onClick={() => handleDeleteCamera(cam.id, cam.name)}
                            title="Xóa camera"
                          >
                            Xóa
                          </button>
                        </div>
                        {tResult && (
                          <div className={`cam-test-inline-result ${tResult.ok ? "ok" : "err"}`}>
                            {tResult.ok ? `Ping tốt: ${tResult.latency_ms}ms (${tResult.resolution})` : (tResult.error || "Mất kết nối")}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {modalCamera && (
        <CameraModal
          camera={modalCamera === "new" ? null : modalCamera}
          prefill={cameraPrefill}
          onClose={() => {
            setModalCamera(null);
            setCameraPrefill(null);
          }}
          onSave={handleSaveCamera}
        />
      )}
    </div>
  );
}

function EventsView() {
  const [events, setEvents] = useState<AdminEvent[]>([]);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [selectedJob, setSelectedJob] = useState<AdminJob | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<AdminEvent | null>(null);
  const [feedbackType, setFeedbackType] = useState<"false_positive" | "false_negative" | "wrong_class" | "wrong_box">("false_positive");
  const [expectedClass, setExpectedClass] = useState(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const modalNotice = useMessage();
  const notice = useMessage();
  useEffect(() => {
    let active = true;
    async function refresh() {
      const params = new URLSearchParams();
      if (dateFrom) params.set("date_from", dateFrom);
      if (dateTo) params.set("date_to", dateTo);
      try { const value = await api<AdminEvent[]>(`/api/admin/events?${params}`); if (active) setEvents(value); }
      catch (reason) { if (active) notice.fail(reason); }
    }
    void refresh();
    const timer = window.setInterval(refresh, 3000);
    return () => { active = false; window.clearInterval(timer); };
  }, [dateFrom, dateTo]);
  useEffect(() => {
    if (!selectedJobId) { setSelectedJob(null); return; }
    api<AdminJob>(`/api/admin/jobs/${selectedJobId}`).then(setSelectedJob).catch(notice.fail);
  }, [selectedJobId]);

  function openEventDetail(item: AdminEvent) {
    setSelectedEvent(item);
    setFeedbackType("false_positive");
    setExpectedClass(item.class_id === 0 ? 1 : 0);
    setComment("");
    modalNotice.clear();
  }

  async function submitEventFeedback(event: React.FormEvent) {
    event.preventDefault();
    if (!selectedEvent) return;
    setSubmitting(true);
    modalNotice.clear();
    const endpoint =
      selectedEvent.source_type === "video"
        ? `/api/admin/events/${selectedEvent.id}/feedback`
        : `/api/admin/realtime-events/${selectedEvent.id}/feedback`;
    try {
      await api(endpoint, json("POST", {
        type: feedbackType,
        expected_class: feedbackType === "false_negative" || feedbackType === "wrong_class" ? expectedClass : null,
        comment: comment.trim() || "Admin vận hành báo cảnh báo sai từ luồng cảnh báo.",
      }));
      setEvents((items) =>
        items.map((item) =>
          item.id === selectedEvent.id ? { ...item, reported_feedback_status: "pending" } : item
        )
      );
      setSelectedEvent(null);
      notice.success("Đã gửi báo cáo sai kèm ảnh minh chứng cho admin mô hình kiểm duyệt.");
    } catch (reason) {
      modalNotice.fail(reason);
    } finally {
      setSubmitting(false);
    }
  }

  function feedbackBadgeText(status?: string | null) {
    if (status === "pending") return "Đã báo cáo sai (Chờ duyệt)";
    if (status === "accepted") return "Đã duyệt đưa vào dữ liệu";
    if (status === "rejected") return "Báo cáo đã từ chối";
    return null;
  }

  return <div className="page">
    <div className="page-header"><div><p className="eyebrow">Quản trị vận hành</p><h1>Luồng cảnh báo</h1><p className="muted">Sự kiện từ camera giám sát, webcam realtime và video tải lên, mới nhất ở trên. Bấm vào từng cảnh báo để xem chi tiết hoặc báo cáo sai.</p></div><span className="count-label">{events.length} sự kiện gần đây</span></div>
    <Notice message={notice.message} error={notice.error} />
    <div className="date-filter"><label>Từ ngày<input type="date" value={dateFrom} onChange={(event) => setDateFrom(event.target.value)} /></label><label>Đến ngày<input type="date" value={dateTo} onChange={(event) => setDateTo(event.target.value)} /></label><button className="text-button" onClick={() => { setDateFrom(""); setDateTo(""); }}>Xóa lọc</button></div>
    <div className="event-feed">{events.length ? events.map((item) => {
      const fbLabel = feedbackBadgeText(item.reported_feedback_status);
      return <article
        className={`event-row clickable ${item.class_id === 1 ? "fire-event" : "smoke-event"}`}
        key={item.id}
        role="button"
        tabIndex={0}
        onClick={() => openEventDetail(item)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            openEventDetail(item);
          }
        }}
      >
        <div className={`event-accent ${item.class_id === 1 ? "fire" : "smoke"}`} />
        {item.evidence_url && <img src={item.evidence_url} alt={`Khung hình phát hiện ${className(item.class_id)}`} />}
        <div className="event-body"><div className="event-topline"><span className="eyebrow">{className(item.class_id)} · {item.source_type === "camera" ? "Camera giám sát" : item.source_type === "webcam" ? "Webcam realtime" : "Video tải lên"}</span><time>{formatDate(item.created_at)}</time></div>
          <h2>{item.contact.full_name || item.username}</h2>
          <p><strong>{item.video_name}</strong> · {formatVideoTime(item.start_ms)} – {formatVideoTime(item.end_ms)} · độ tin cậy cao nhất {Math.round(item.peak_confidence * 100)}%</p>
          <p className="muted">{item.contact.phone || "Chưa có số điện thoại"} · {item.contact.address || "Chưa có địa chỉ"}</p>
          <small>Zalo: {item.notification_status === "sent" ? "Đã gửi" : item.notification_status === "pending" ? "Đang chờ gửi" : item.notification_status === "failed" ? "Gửi thất bại" : item.notification_status === "skipped" ? "Chưa cấu hình bot" : "Chưa cấu hình"}</small>
          <div className="event-actions" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="text-button" onClick={() => openEventDetail(item)}>
              {item.reported_feedback_status === "pending" ? "Xem chi tiết" : "Xem & Báo cáo sai"}
            </button>
            {item.job_id && <button type="button" className="text-button" onClick={() => setSelectedJobId(item.job_id)}>Xem thông tin video</button>}
            {fbLabel && <span className={`event-feedback-badge ${item.reported_feedback_status}`}>{fbLabel}</span>}
          </div>
        </div>
      </article>;
    }) : <p className="empty-state">Chưa có sự kiện nào từ các video đã xử lý.</p>}</div>
    {selectedEvent && <div className="modal-backdrop" onClick={() => setSelectedEvent(null)}><section className="modal admin-event-modal" onClick={(event) => event.stopPropagation()}>
      <div className="modal-head">
        <div>
          <p className="eyebrow">{className(selectedEvent.class_id)} · {selectedEvent.source_type === "camera" ? "Camera giám sát" : selectedEvent.source_type === "webcam" ? "Webcam realtime" : "Video tải lên"}</p>
          <h2>{selectedEvent.video_name}</h2>
        </div>
        <button type="button" className="text-button" onClick={() => setSelectedEvent(null)}>Đóng</button>
      </div>
      <Notice message={modalNotice.message} error={modalNotice.error} />
      {selectedEvent.evidence_url ? (
        <img className="admin-event-modal-img" src={selectedEvent.evidence_url} alt={`Khung hình minh chứng ${className(selectedEvent.class_id)}`} />
      ) : (
        <p className="empty-state">Sự kiện này chưa có ảnh minh chứng đính kèm.</p>
      )}
      <div className="admin-event-meta">
        <p><strong>Tài khoản:</strong> {selectedEvent.contact.full_name || selectedEvent.username} ({selectedEvent.username})</p>
        <p className="muted">{selectedEvent.contact.phone || "Chưa có SĐT"} · {selectedEvent.contact.address || "Chưa có địa chỉ"}</p>
        <p><strong>Thời điểm:</strong> {formatDate(selectedEvent.created_at)} · Độ tin cậy cao nhất {Math.round(selectedEvent.peak_confidence * 100)}%</p>
        {selectedEvent.job_id && (
          <p><button type="button" className="text-button" onClick={() => { const jId = selectedEvent.job_id; setSelectedEvent(null); setSelectedJobId(jId); }}>Mở video kết quả</button></p>
        )}
      </div>
      {selectedEvent.reported_feedback_status === "pending" && (
        <p className="notice success">Sự kiện này đã được báo cáo sai và đang nằm trong hàng đợi kiểm duyệt của Admin Model.</p>
      )}
      <form onSubmit={submitEventFeedback}>
        <label>Vấn đề phát hiện
          <select value={feedbackType} onChange={(e) => setFeedbackType(e.target.value as typeof feedbackType)}>
            <option value="false_positive">Phát hiện nhầm (không có lửa/khói)</option>
            <option value="wrong_class">Sai loại (nhầm giữa Khói và Lửa)</option>
            <option value="wrong_box">Sai vị trí box</option>
            <option value="false_negative">Bỏ sót lửa hoặc khói khác</option>
          </select>
        </label>
        {(feedbackType === "false_negative" || feedbackType === "wrong_class") && (
          <label>Loại đúng
            <select value={expectedClass} onChange={(e) => setExpectedClass(Number(e.target.value))}>
              <option value={0}>Khói</option>
              <option value={1}>Lửa</option>
            </select>
          </label>
        )}
        <label>Mô tả thêm
          <textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={3} placeholder="Ví dụ: nhận diện nhầm bàn tay người hoặc ánh đèn thành khói." />
        </label>
        <p className="small muted">Ảnh minh chứng sẽ được chuyển sang hàng đợi của Admin Model để gán nhãn lại hoặc đánh dấu nền âm tính trước khi huấn luyện.</p>
        <div className="modal-actions-bar">
          <button type="submit" className="button primary" disabled={submitting || !selectedEvent.evidence_url}>
            {submitting ? "Đang gửi..." : "Gửi báo cáo sai"}
          </button>
          <button type="button" className="button" onClick={() => setSelectedEvent(null)}>Đóng</button>
        </div>
      </form>
    </section></div>}
    {selectedJobId && <div className="modal-backdrop" onClick={() => setSelectedJobId(null)}><section className="modal admin-video-modal" onClick={(event) => event.stopPropagation()}>
      <div className="modal-head"><div><p className="eyebrow">Video tải lên</p><h2>{selectedJob?.original_name || "Đang tải..."}</h2></div><button className="text-button" onClick={() => setSelectedJobId(null)}>Đóng</button></div>
      {selectedJob && <><p>{selectedJob.contact.full_name || selectedJob.username} · {formatDate(selectedJob.created_at)} · {jobLabels[selectedJob.status]}</p>
        {selectedJob.video_url ? <video controls preload="metadata" src={selectedJob.video_url} /> : <p>Video kết quả chưa sẵn sàng.</p>}
        <p>Thời lượng {formatVideoTime(selectedJob.duration_ms)} · {selectedJob.processed_frames} khung đã xử lý · {selectedJob.events_count} sự kiện</p>
        {selectedJob.events?.map((event) => <p key={event.id}>{className(event.class_id)} · {formatVideoTime(event.start_ms)} – {formatVideoTime(event.end_ms)} · {Math.round(event.peak_confidence * 100)}%</p>)}
      </>}
    </section></div>}
  </div>;
}

function AdminJobsView() {
  const [jobs, setJobs] = useState<AdminJob[]>([]);
  const notice = useMessage();
  useEffect(() => {
    let active = true;
    async function refresh() {
      try { const values = await api<AdminJob[]>("/api/admin/jobs"); if (active) setJobs(values); }
      catch (reason) { if (active) notice.fail(reason); }
    }
    void refresh();
    const timer = window.setInterval(refresh, 5000);
    return () => { active = false; window.clearInterval(timer); };
  }, []);
  return <div className="page">
    <div className="page-header"><div><p className="eyebrow">Quản trị vận hành</p><h1>Lịch sử video</h1><p className="muted">Theo dõi các tác vụ của mọi người dùng, kể cả video không tạo cảnh báo.</p></div><span className="count-label">{jobs.length} tác vụ gần đây</span></div>
    <Notice message={notice.message} error={notice.error} />
    {jobs.length ? <div className="table-scroll"><table><thead><tr><th>Người dùng</th><th>Video</th><th>Tải lên</th><th>Trạng thái</th><th>Sự kiện</th></tr></thead><tbody>{jobs.map((job) => <tr key={job.id}>
      <td><strong>{job.contact.full_name || job.username}</strong><small>{job.username}</small></td><td>{job.original_name}</td><td>{formatDate(job.created_at)}</td><td><span className={`status ${job.status}`}>{jobLabels[job.status]}</span></td><td>{job.events_count}</td>
    </tr>)}</tbody></table></div> : <p className="empty-state">Chưa có video nào được tải lên.</p>}
  </div>;
}

function AccountsView() {
  const [users, setUsers] = useState<User[]>([]);
  const [selected, setSelected] = useState<User | null>(null);
  const [editActive, setEditActive] = useState(true);
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editAddress, setEditAddress] = useState("");
  const [editPassword, setEditPassword] = useState("");
  const notice = useMessage();

  async function refresh() {
    try { setUsers(await api<User[]>("/api/admin/users")); }
    catch (reason) { notice.fail(reason); }
  }
  useEffect(() => { void refresh(); }, []);
  function choose(user: User) {
    setSelected(user); setEditActive(user.active);
    setEditName(user.profile.full_name || ""); setEditPhone(user.profile.phone || "");
    setEditAddress(user.profile.address || ""); setEditPassword("");
  }
  async function update() {
    if (!selected) return;
    try {
      await api(`/api/admin/users/${selected.id}`, json("PATCH", {
        active: editActive, full_name: editName, phone: editPhone,
        address: editAddress, ...(editPassword ? { new_password: editPassword } : {}),
      }));
      notice.success("Đã cập nhật tài khoản.");
      setSelected(null);
      await refresh();
    } catch (reason) { notice.fail(reason); }
  }
  async function disable() {
    if (!selected) return;
    try {
      await api(`/api/admin/users/${selected.id}`, { method: "DELETE" });
      notice.success("Đã khóa tài khoản. Lịch sử video và phản hồi được giữ để đối chiếu.");
      setSelected(null);
      await refresh();
    } catch (reason) { notice.fail(reason); }
  }
  return <div className="page">
    <div className="page-header"><div><p className="eyebrow">Quản trị vận hành</p><h1>Tài khoản và quyền</h1><p className="muted">Tài khoản tự đăng ký luôn bắt đầu với quyền người dùng.</p></div></div>
    <Notice message={notice.message} error={notice.error} />
    <div className="admin-split"><section><h2>Danh sách tài khoản</h2><div className="table-scroll"><table><thead><tr><th>Tài khoản</th><th>Vai trò</th><th>Số camera</th><th>Trạng thái</th><th></th></tr></thead><tbody>
      {users.map((user) => <tr key={user.id}><td><strong>{user.profile.full_name || user.username}</strong><small>{user.username}</small></td><td>{user.roles.join(", ")}</td><td><span className="count-pill">{user.cameras_count ?? 0}</span></td><td>{user.active ? "Hoạt động" : "Đã khóa"}</td><td>{user.roles.length === 1 && user.roles[0] === "user" ? <button className="text-button" onClick={() => choose(user)}>Chỉnh sửa</button> : <span className="muted-lock-icon" title="Tài khoản quản trị viên (Được khóa bảo vệ)"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg></span>}</td></tr>)}
    </tbody></table></div></section>
      <aside>{selected ? <><h2>Chỉnh sửa {selected.username}</h2>
          <div className="admin-user-stat-card">
            <span className="stat-label">Số camera kết nối:</span>
            <span className="stat-value">{selected.cameras_count ?? 0} thiết bị</span>
          </div>
          <div className="admin-privacy-banner">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
            <small>Quản trị viên chỉ có thể xem số lượng camera và ảnh chứng cứ cảnh báo, không được phép xem luồng trực tiếp của người dùng.</small>
          </div>
          <div className="stack-form">
          <label>Họ tên<input value={editName} onChange={(event) => setEditName(event.target.value)} maxLength={120} /></label>
          <label>Số điện thoại<input value={editPhone} onChange={(event) => setEditPhone(event.target.value)} maxLength={30} /></label>
          <label>Địa chỉ<textarea value={editAddress} onChange={(event) => setEditAddress(event.target.value)} maxLength={300} rows={2} /></label>
          <label>Mật khẩu mới (để trống nếu giữ nguyên)<input type="password" value={editPassword} onChange={(event) => setEditPassword(event.target.value)} minLength={10} /></label>
          <label className="check-row"><input type="checkbox" checked={editActive} onChange={(event) => setEditActive(event.target.checked)} />Tài khoản hoạt động</label>
          <div className="inline-actions"><button className="button primary" onClick={update}>Lưu thay đổi</button><button className="text-button" onClick={() => setSelected(null)}>Hủy</button>{editActive && <button className="text-button danger-text" onClick={disable}>Khóa tài khoản</button>}</div>
        </div></> : <p className="muted">Chọn một tài khoản người dùng để chỉnh sửa. Quản trị viên chỉ xem được tổng số lượng camera của người dùng, không được phép xem luồng live vì quyền riêng tư.</p>}
      </aside>
    </div>
  </div>;
}

function VersionsView() {
  const [models, setModels] = useState<ModelVersion[]>([]);
  const notice = useMessage();

  async function refresh() {
    try {
      setModels(await api<ModelVersion[]>("/api/admin/models"));
    } catch (error) {
      notice.fail(error);
    }
  }

  useEffect(() => {
    void refresh();
  }, []);

  const activeModel = models.find((m) => m.status === "active") || models[0];

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <p className="eyebrow">Quản trị vận hành</p>
          <h1>Phiên bản mô hình AI</h1>
          <p className="muted">Theo dõi phiên bản mô hình AI đang vận hành trên hệ thống web.</p>
        </div>
      </div>

      <Notice message={notice.message} error={notice.error} />

      <div className="notice" style={{ marginBottom: "1.5rem" }}>
        <span>ℹ️</span>
        <div>
          Toàn bộ việc huấn luyện, tải mô hình từ DagsHub MLflow, kiểm định, kích hoạt và rollback được quản lý tập trung bởi <strong>Quản trị viên Mô hình (Admin Model)</strong>.
        </div>
      </div>

      {activeModel ? (
        <div
          className="active-model-card"
          style={{
            background: "var(--bg-surface)",
            border: "1px solid var(--border-default)",
            borderRadius: "var(--radius-lg)",
            padding: "2rem",
            marginBottom: "2rem",
            boxShadow: "var(--shadow-sm)",
          }}
        >
          <div className="split-title" style={{ marginBottom: "1rem" }}>
            <div>
              <span className="eyebrow" style={{ color: "var(--color-fire)", fontWeight: 700 }}>
                MÔ HÌNH ĐANG HOẠT ĐỘNG
              </span>
              <h2 style={{ fontSize: "1.5rem", margin: "0.4rem 0" }}>{activeModel.name}</h2>
            </div>
            <span className="status completed" style={{ fontSize: "0.85rem", padding: "0.4rem 1rem" }}>
              ● ĐANG SỬ DỤNG
            </span>
          </div>

          <p className="muted" style={{ marginBottom: "1.2rem" }}>
            Kích hoạt lúc: <strong>{activeModel.activated_at ? formatDate(activeModel.activated_at) : formatDate(activeModel.created_at)}</strong> · 
            SHA-256: <code style={{ fontFamily: "var(--font-mono)", color: "#38bdf8" }}>{activeModel.sha256.slice(0, 16)}...</code>
          </p>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
              gap: "1rem",
              marginBottom: "1.5rem",
            }}
          >
            <div
              style={{
                background: "var(--bg-surface-elevated)",
                padding: "1rem",
                borderRadius: "var(--radius-md)",
                border: "1px solid var(--border-subtle)",
              }}
            >
              <span className="small muted">Kiến trúc</span>
              <p style={{ fontWeight: 600, fontSize: "1.05rem", margin: "0.2rem 0 0" }}>YOLO11n</p>
            </div>
            <div
              style={{
                background: "var(--bg-surface-elevated)",
                padding: "1rem",
                borderRadius: "var(--radius-md)",
                border: "1px solid var(--border-subtle)",
              }}
            >
              <span className="small muted">Kích thước ảnh (imgsz)</span>
              <p style={{ fontWeight: 600, fontSize: "1.05rem", margin: "0.2rem 0 0" }}>
                {(activeModel.config as Record<string, unknown>)?.imgsz
                  ? String((activeModel.config as Record<string, unknown>).imgsz)
                  : "832"}
              </p>
            </div>
            <div
              style={{
                background: "var(--bg-surface-elevated)",
                padding: "1rem",
                borderRadius: "var(--radius-md)",
                border: "1px solid var(--border-subtle)",
              }}
            >
              <span className="small muted">Số lớp nhận diện</span>
              <p style={{ fontWeight: 600, fontSize: "1.05rem", margin: "0.2rem 0 0" }}>2 (0: Khói, 1: Lửa)</p>
            </div>
          </div>

          <details>
            <summary style={{ cursor: "pointer", color: "var(--color-fire)", fontWeight: 600 }}>
              Xem báo cáo metrics chi tiết
            </summary>
            <pre
              style={{
                background: "var(--bg-surface-subtle)",
                padding: "1rem",
                borderRadius: "var(--radius-sm)",
                marginTop: "0.8rem",
                fontSize: "0.82rem",
                overflowX: "auto",
              }}
            >
              {JSON.stringify(activeModel.metrics, null, 2)}
            </pre>
          </details>
        </div>
      ) : (
        <div className="empty-panel">
          <p>Chưa có phiên bản mô hình nào được kích hoạt.</p>
        </div>
      )}

      <h2>Lịch sử các phiên bản mô hình</h2>
      <div className="version-list" style={{ marginTop: "1rem" }}>
        {models.map((model) => (
          <article key={model.id} className="version-row">
            <div>
              <div className="split-title">
                <h3>{model.name}</h3>
                <span className={`status ${model.status}`}>
                  {modelLabels[model.status] || model.status}
                </span>
              </div>
              <p className="muted small">
                Tạo: {formatDate(model.created_at)}
                {model.activated_at && ` · Kích hoạt: ${formatDate(model.activated_at)}`} · 
                SHA256: {model.sha256.slice(0, 14)}...
              </p>
              <details>
                <summary>Xem metrics</summary>
                <pre>{JSON.stringify(model.metrics, null, 2)}</pre>
              </details>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}


function ReviewsView() {
  const [items, setItems] = useState<Feedback[]>([]);
  const [state, setState] = useState("pending");
  const [selected, setSelected] = useState<Feedback | null>(null);
  const [decision, setDecision] = useState<"accepted" | "rejected">("accepted");
  const [annotationStatus, setAnnotationStatus] = useState<"objects" | "background" | null>(null);
  const [boxes, setBoxes] = useState<AnnotationBox[]>([]);
  const [suggestedBoxes, setSuggestedBoxes] = useState<AnnotationBox[]>([]);
  const [drawClass, setDrawClass] = useState<0 | 1>(0);
  const [reviewNote, setReviewNote] = useState("");
  const [saving, setSaving] = useState(false);
  const notice = useMessage();
  useEffect(() => {
    let active = true;
    api<Feedback[]>(`/api/model-admin/feedback?state=${state}`).then((value) => { if (active) setItems(value); }).catch((reason) => { if (active) notice.fail(reason); });
    return () => { active = false; };
  }, [state]);
  useEffect(() => {
    if (!selected) { setSuggestedBoxes([]); return; }
    let active = true;
    setSuggestedBoxes([]);
    api<AnnotationBox[]>(`/api/model-admin/feedback/${selected.id}/suggested-boxes`)
      .then((value) => { if (active) setSuggestedBoxes(value); })
      .catch((reason) => { if (active) notice.fail(reason); });
    return () => { active = false; };
  }, [selected?.id]);
  async function review(event: React.FormEvent) {
    event.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      await api(`/api/model-admin/feedback/${selected.id}`, json("PATCH", {
        decision,
        annotation_status: decision === "accepted" ? annotationStatus : null,
        annotations: decision === "accepted" ? boxes : [],
        review_note: reviewNote,
      }));
      setItems(await api<Feedback[]>(`/api/model-admin/feedback?state=${state}`));
      setSelected(null);
      notice.success("Đã lưu nhãn và kết quả kiểm tra toàn ảnh.");
    } catch (reason) { notice.fail(reason); }
    finally { setSaving(false); }
  }
  async function downloadExport() {
    try {
      const response = await api<Response>("/api/model-admin/exports", { method: "POST" });
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url; link.download = "mau-da-gan-nhan.zip"; link.click();
      URL.revokeObjectURL(url);
    } catch (reason) { notice.fail(reason); }
  }
  function choose(item: Feedback) {
    setSelected(item);
    setDecision(item.status === "rejected" ? "rejected" : "accepted");
    setAnnotationStatus(item.annotation_status || null);
    setBoxes(item.annotations || []);
    setDrawClass(item.expected_class === 1 ? 1 : 0);
    setReviewNote(item.review_note || "");
    notice.clear();
  }
  function importSuggestions() {
    setBoxes((current) => [
      ...current,
      ...suggestedBoxes.filter((suggestion) => !current.some((box) =>
        box.class_id === suggestion.class_id &&
        Math.abs(box.x1 - suggestion.x1) < 0.01 &&
        Math.abs(box.y1 - suggestion.y1) < 0.01 &&
        Math.abs(box.x2 - suggestion.x2) < 0.01 &&
        Math.abs(box.y2 - suggestion.y2) < 0.01
      )),
    ]);
    setAnnotationStatus("objects");
  }
  const annotationValid = annotationStatus === "background" ? boxes.length === 0 : annotationStatus === "objects" && boxes.length > 0;
  return <div className="page"><div className="page-header"><div><p className="eyebrow">Quản trị mô hình</p><h1>Phản hồi dự đoán</h1><p className="muted">Gắn nhãn mọi vùng lửa/khói trên ảnh gốc rồi xác nhận toàn ảnh trước khi xuất.</p></div><button className="button secondary" onClick={downloadExport}>Xuất ảnh và nhãn YOLO đã duyệt</button></div>
    <Notice message={notice.message} error={notice.error} />
    <div className="tabs">{["pending", "accepted", "rejected", "all"].map((item) => <button key={item} className={state === item ? "active" : ""} onClick={() => setState(item)}>{item === "pending" ? "Chờ duyệt" : item === "accepted" ? "Đã chấp nhận" : item === "rejected" ? "Đã từ chối" : "Tất cả"}</button>)}</div>
    <div className="review-layout"><div className="review-list">{items.length ? items.map((item) => <button key={item.id} className={selected?.id === item.id ? "review-item selected" : "review-item"} onClick={() => choose(item)}><img src={item.image_url} alt="Khung hình phản hồi" /><span><strong>{item.video_name}</strong><small>{item.username} · {formatVideoTime(item.video_time_ms)}</small><small>{feedbackLabels[item.type] || item.type} · {formatDate(item.created_at)}</small><small>{item.annotation_status ? "Đã kiểm tra toàn ảnh" : item.status === "accepted" ? "Cần gắn nhãn lại" : "Chưa gắn nhãn"}</small></span></button>) : <p className="empty-state">Không có phản hồi trong nhóm này.</p>}</div>
      <aside className="review-panel">{selected ? <><h2>Kiểm tra mẫu</h2><p><strong>{feedbackLabels[selected.type] || selected.type}</strong> · {selected.comment || "Không có ghi chú"}</p><form className="stack-form" onSubmit={review}>
        <label>Quyết định<select value={decision} onChange={(event) => setDecision(event.target.value as typeof decision)}><option value="accepted">Duyệt ảnh đã gắn nhãn</option><option value="rejected">Từ chối phản hồi</option></select></label>
        {decision === "accepted" && <><div className="annotation-status"><label className="check-row"><input type="radio" name="annotation-status" checked={annotationStatus === "objects"} onChange={() => setAnnotationStatus("objects")} />Ảnh có lửa hoặc khói</label><label className="check-row"><input type="radio" name="annotation-status" checked={annotationStatus === "background"} disabled={boxes.length > 0} onChange={() => setAnnotationStatus("background")} />Ảnh âm tính: không có lửa hoặc khói ở bất kỳ vị trí nào</label></div>
          {annotationStatus !== "background" && <label>Lớp cho box mới<select value={drawClass} onChange={(event) => setDrawClass(Number(event.target.value) as 0 | 1)}><option value={0}>Khói</option><option value={1}>Lửa</option></select></label>}
        <p className="small muted">Gắn nhãn trên ảnh gốc bên dưới. Box dự đoán tham khảo chưa được lưu làm nhãn.</p>
          {suggestedBoxes.length > 0 && <button type="button" className="button secondary" onClick={importSuggestions}>Sao chép {suggestedBoxes.length} box dự đoán vào ảnh để kiểm tra</button>}
          <AnnotationEditor key={selected.id} imageUrl={selected.image_url} boxes={boxes} setBoxes={setBoxes} drawClass={drawClass} onDraw={() => setAnnotationStatus("objects")} />
        <p className="small muted">Kiểm tra, sửa hoặc xóa từng box dự đoán đã sao chép; thêm box cho mọi vùng lửa/khói còn thiếu trước khi duyệt. Chỉ chọn ảnh âm tính khi toàn ảnh không có lửa hoặc khói.</p>
        </>}
        <p className="small muted">{selected.realtime_session_id ? "Ảnh được chụp trực tiếp từ phiên webcam tại thời điểm user gửi phản hồi." : "Video kết quả chỉ để tham khảo. Không thể vẽ box trực tiếp trên video này."}</p>
        {!selected.realtime_session_id && <video key={selected.id} controls preload="metadata" src={`/api/model-admin/feedback/${selected.id}/video`} onLoadedMetadata={(event) => { event.currentTarget.currentTime = selected.video_time_ms / 1000; }} />}
        <label>Ghi chú duyệt<textarea value={reviewNote} onChange={(event) => setReviewNote(event.target.value)} rows={3} /></label><button className="button primary" disabled={saving || (decision === "accepted" && !annotationValid)}>{saving ? "Đang lưu..." : decision === "accepted" ? "Xác nhận đã kiểm tra toàn ảnh" : "Từ chối phản hồi"}</button>
      </form></> : <p className="empty-state">Chọn một phản hồi để xem chi tiết.</p>}</aside>
    </div>
  </div>;
}

function CandidatesView() {
  const [tab, setTab] = useState<"mlflow" | "retrain" | "benchmark" | "versions" | "manual">("mlflow");
  const [mlflowStatus, setMlflowStatus] = useState<MlflowStatus | null>(null);
  const [runs, setRuns] = useState<MlflowRun[]>([]);
  const [loadingRuns, setLoadingRuns] = useState(false);
  const [selectedRun, setSelectedRun] = useState<MlflowRun | null>(null);
  const [importModelName, setImportModelName] = useState("");
  const [importing, setImporting] = useState(false);

  // Huấn luyện lại (Retrain Hub)
  const [retrainStats, setRetrainStats] = useState<RetrainStats | null>(null);
  const [retrainRuns, setRetrainRuns] = useState<RetrainRun[]>([]);
  const [loadingRetrain, setLoadingRetrain] = useState(false);
  const [triggeringRetrain, setTriggeringRetrain] = useState(false);
  const [retrainEpochs, setRetrainEpochs] = useState(25);

  // Danh sách phiên bản trong DB & Kích hoạt / Rollback
  const [dbModels, setDbModels] = useState<ModelVersion[]>([]);
  const [loadingDbModels, setLoadingDbModels] = useState(false);
  const [activatingId, setActivatingId] = useState<string | null>(null);

  // Kiểm định Golden Test
  const [datasetStatus, setDatasetStatus] = useState<DatasetStatus | null>(null);
  const [loadingDataset, setLoadingDataset] = useState(false);
  const [benchmarks, setBenchmarks] = useState<BenchmarkRun[]>([]);
  const [loadingBenchmarks, setLoadingBenchmarks] = useState(false);
  const [selectedBenchmarkModel, setSelectedBenchmarkModel] = useState<string>("");
  const [runningBenchmarkId, setRunningBenchmarkId] = useState<string | null>(null);
  const [comparison, setComparison] = useState<BenchmarkComparison | null>(null);
  const [comparingCandidateId, setComparingCandidateId] = useState<string | null>(null);

  // Form nộp thủ công
  const [file, setFile] = useState<File | null>(null);
  const [name, setName] = useState("");
  const [metrics, setMetrics] = useState("");
  const [busy, setBusy] = useState(false);
  const notice = useMessage();

  async function loadMlflow() {
    setLoadingRuns(true);
    try {
      const [statusRes, runsRes] = await Promise.all([
        api<MlflowStatus>("/api/model-admin/mlflow/status"),
        api<MlflowRun[]>("/api/model-admin/mlflow/runs"),
      ]);
      setMlflowStatus(statusRes);
      setRuns(runsRes);
    } catch (err) {
      notice.fail(err);
    } finally {
      setLoadingRuns(false);
    }
  }

  async function loadDbModels() {
    setLoadingDbModels(true);
    try {
      const res = await api<ModelVersion[]>("/api/model-admin/models");
      setDbModels(res);
      if (res.length > 0 && !selectedBenchmarkModel) {
        setSelectedBenchmarkModel(res[0].id);
      }
    } catch (err) {
      notice.fail(err);
    } finally {
      setLoadingDbModels(false);
    }
  }

  async function loadDataset() {
    setLoadingDataset(true);
    try {
      const res = await api<DatasetStatus>("/api/model-admin/benchmarks/dataset-status");
      setDatasetStatus(res);
    } catch (err) {
      notice.fail(err);
    } finally {
      setLoadingDataset(false);
    }
  }

  async function loadBenchmarks() {
    setLoadingBenchmarks(true);
    try {
      const res = await api<BenchmarkRun[]>("/api/model-admin/benchmarks");
      setBenchmarks(res);
    } catch (err) {
      notice.fail(err);
    } finally {
      setLoadingBenchmarks(false);
    }
  }

  async function triggerBenchmark() {
    if (!selectedBenchmarkModel) return;
    setRunningBenchmarkId(selectedBenchmarkModel);
    try {
      await api("/api/model-admin/benchmarks/run", json("POST", { model_id: selectedBenchmarkModel }));
      notice.success("Đã bắt đầu kiểm định mô hình trên tập Golden Test! Hệ thống đang xử lý trong nền.");
      await loadBenchmarks();
    } catch (err) {
      notice.fail(err);
    } finally {
      setRunningBenchmarkId(null);
    }
  }

  async function compareWithActive(candidateId: string) {
    setComparingCandidateId(candidateId);
    try {
      const res = await api<BenchmarkComparison>(`/api/model-admin/benchmarks/compare/${candidateId}`);
      setComparison(res);
      notice.clear();
    } catch (err) {
      notice.fail(err);
    } finally {
      setComparingCandidateId(null);
    }
  }

  async function loadRetrainData() {
    setLoadingRetrain(true);
    try {
      const [statsRes, runsRes] = await Promise.all([
        api<RetrainStats>("/api/model-admin/retrain/stats"),
        api<RetrainRun[]>("/api/model-admin/retrain/runs"),
      ]);
      setRetrainStats(statsRes);
      setRetrainRuns(runsRes);
    } catch (err) {
      notice.fail(err);
    } finally {
      setLoadingRetrain(false);
    }
  }

  async function triggerRetrain() {
    setTriggeringRetrain(true);
    try {
      const res = await api<RetrainRun>("/api/model-admin/retrain/trigger", json("POST", { epochs: retrainEpochs }));
      notice.success(`Đã kích hoạt huấn luyện trên Kaggle thành công! Kernel: ${res.kernel_slug}`);
      await loadRetrainData();
    } catch (err) {
      notice.fail(err);
    } finally {
      setTriggeringRetrain(false);
    }
  }

  useEffect(() => {
    if (tab === "mlflow") {
      void loadMlflow();
    } else if (tab === "retrain") {
      void loadRetrainData();
    } else if (tab === "versions") {
      void loadDbModels();
    } else if (tab === "benchmark") {
      void loadDataset();
      void loadBenchmarks();
      void loadDbModels();
    }
  }, [tab]);

  useEffect(() => {
    if (tab !== "benchmark") return;
    const hasRunning = benchmarks.some((b) => b.status === "running" || b.status === "queued");
    if (!hasRunning) return;
    const interval = setInterval(() => {
      void loadBenchmarks();
    }, 3000);
    return () => clearInterval(interval);
  }, [tab, benchmarks]);

  useEffect(() => {
    if (tab !== "retrain") return;
    const hasRunning = retrainRuns.some((r) => r.status === "running" || r.status === "queued");
    if (!hasRunning) return;
    const interval = setInterval(async () => {
      const running = retrainRuns.find((r) => r.status === "running" || r.status === "queued");
      if (running) {
        try {
          await api(`/api/model-admin/retrain/runs/${running.id}/status`);
        } catch {}
      }
      void loadRetrainData();
    }, 5000);
    return () => clearInterval(interval);
  }, [tab, retrainRuns]);

  function startImport(run: MlflowRun) {
    setSelectedRun(run);
    setImportModelName(run.run_name || `model-${run.run_id.slice(0, 8)}`);
  }

  async function confirmImport(activateNow: boolean) {
    if (!selectedRun) return;
    const finalName = importModelName.trim() || selectedRun.run_name;
    setImporting(true);
    try {
      await api("/api/model-admin/mlflow/import", json("POST", {
        run_id: selectedRun.run_id,
        model_name: finalName,
        artifact_path: selectedRun.checkpoint_path || "model/best.pt",
        activate_now: activateNow,
      }));
      if (activateNow) {
        notice.success(`Đã tải về và kích hoạt mô hình '${finalName}' thành công! Toàn bộ hệ thống web và webcam hiện đang sử dụng mô hình mới nhất này.`);
      } else {
        notice.success(`Đã tải về mô hình ứng viên '${finalName}'. Bạn có thể kiểm tra và kích hoạt tại tab 'Phiên bản & Rollback'.`);
      }
      setSelectedRun(null);
      setImportModelName("");
      await loadMlflow();
      await loadDbModels();
    } catch (err) {
      notice.fail(err);
    } finally {
      setImporting(false);
    }
  }

  async function activateModel(model: ModelVersion) {
    setActivatingId(model.id);
    try {
      await api(`/api/model-admin/models/${model.id}/activate`, json("POST", { reason: "Kích hoạt bởi Admin Model" }));
      notice.success(`Đã kích hoạt mô hình '${model.name}'. Toàn bộ hệ thống web và webcam hiện đang sử dụng mô hình này.`);
      await loadDbModels();
    } catch (err) {
      notice.fail(err);
    } finally {
      setActivatingId(null);
    }
  }

  async function submitManual(event: React.FormEvent) {
    event.preventDefault();
    if (!file) return;
    const form = new FormData();
    form.append("file", file);
    form.append("name", name);
    form.append("metrics_json", metrics);
    setBusy(true);
    try {
      await api("/api/model-admin/models", { method: "POST", body: form });
      notice.success("Đã đăng ký mô hình ứng viên thủ công. Bạn có thể kích hoạt tại tab 'Phiên bản & Rollback'.");
      setFile(null);
      setName("");
      setMetrics("");
      await loadDbModels();
    } catch (reason) {
      notice.fail(reason);
    } finally {
      setBusy(false);
    }
  }

  async function deleteBenchmark(id: string) {
    if (!confirm("Bạn có chắc chắn muốn xóa lượt kiểm định này không?")) return;
    try {
      await api(`/api/model-admin/benchmarks/${id}`, { method: "DELETE" });
      notice.success("Đã xóa lượt kiểm định thành công.");
      setBenchmarks((prev) => prev.filter((b) => b.id !== id));
      if (comparison?.candidate?.benchmark_id === id || comparison?.base?.benchmark_id === id) {
        setComparison(null);
      }
    } catch (err) {
      notice.fail(err);
    }
  }

  async function deleteMlflowRun(runId: string, runName: string) {
    if (!confirm(`Bạn có chắc chắn muốn xóa lượt chạy "${runName}" trên DagsHub MLflow không?`)) return;
    try {
      await api(`/api/model-admin/mlflow/runs/${runId}`, { method: "DELETE" });
      notice.success(`Đã xóa lượt chạy "${runName}" trên DagsHub MLflow.`);
      setRuns((prev) => prev.filter((r) => r.run_id !== runId));
    } catch (err) {
      notice.fail(err);
    }
  }

  async function deleteRetrainRun(runId: string) {
    if (!confirm("Bạn có chắc chắn muốn xóa bản ghi lịch sử huấn luyện này không?")) return;
    try {
      await api(`/api/model-admin/retrain/runs/${runId}`, { method: "DELETE" });
      notice.success("Đã xóa bản ghi huấn luyện thành công.");
      setRetrainRuns((prev) => prev.filter((r) => r.id !== runId));
    } catch (err) {
      notice.fail(err);
    }
  }

  async function deleteDbModel(modelId: string, modelName: string) {
    if (!confirm(`Bạn có chắc chắn muốn xóa mô hình "${modelName}" không? Các kết quả kiểm định liên quan cũng sẽ được xóa.`)) return;
    try {
      await api(`/api/model-admin/models/${modelId}`, { method: "DELETE" });
      notice.success(`Đã xóa mô hình "${modelName}" thành công.`);
      setDbModels((prev) => prev.filter((m) => m.id !== modelId));
      setBenchmarks((prev) => prev.filter((b) => b.model_version_id !== modelId));
      if (selectedBenchmarkModel === modelId) {
        setSelectedBenchmarkModel("");
      }
    } catch (err) {
      notice.fail(err);
    }
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <p className="eyebrow">Quản trị mô hình</p>
          <h1>Quản lý phiên bản mô hình AI</h1>
          <p className="muted">Tự động đồng bộ checkpoint từ DagsHub MLflow, kiểm định, kích hoạt phiên bản chính hoặc rollback.</p>
        </div>
      </div>

      <Notice message={notice.message} error={notice.error} />

      <div className="tabs" role="tablist">
        <button
          className={tab === "mlflow" ? "active" : ""}
          onClick={() => setTab("mlflow")}
          type="button"
        >
          Đồng bộ DagsHub MLflow
        </button>
        <button
          className={tab === "retrain" ? "active" : ""}
          onClick={() => setTab("retrain")}
          type="button"
        >
          Huấn luyện lại (Kaggle GPU)
        </button>
        <button
          className={tab === "benchmark" ? "active" : ""}
          onClick={() => setTab("benchmark")}
          type="button"
        >
          Kiểm định Golden Test
        </button>
        <button
          className={tab === "versions" ? "active" : ""}
          onClick={() => setTab("versions")}
          type="button"
        >
          Phiên bản &amp; Rollback
        </button>
        <button
          className={tab === "manual" ? "active" : ""}
          onClick={() => setTab("manual")}
          type="button"
        >
          Nộp file thủ công (.pt)
        </button>
      </div>

      {tab === "mlflow" && (
        <div className="mlflow-panel">
          <div className="mlflow-status-card">
            <div className="mlflow-status-left">
              <span
                className={`mlflow-status-indicator ${mlflowStatus?.connected ? "" : "disconnected"}`}
                title={mlflowStatus?.connected ? "Đã kết nối DagsHub" : "Chưa kết nối"}
              />
              <div>
                <strong>DagsHub MLflow Server</strong>
                <p className="mlflow-uri-text">
                  {mlflowStatus?.tracking_uri || "Chưa cấu hình MLFLOW_TRACKING_URI"}
                </p>
              </div>
            </div>
            <button
              className="button secondary"
              type="button"
              disabled={loadingRuns}
              onClick={loadMlflow}
            >
              {loadingRuns ? "Đang đồng bộ..." : "Làm mới danh sách"}
            </button>
          </div>

          {selectedRun && (
            <div className="import-confirm-card" style={{ maxWidth: "600px" }}>
              <h3>Tải mô hình từ DagsHub MLflow</h3>
              <p className="small muted">
                Run ID: <code>{selectedRun.run_id.slice(0, 10)}...</code> · Checkpoint: <code>{selectedRun.checkpoint_path || "model/best.pt"}</code>
              </p>
              <label>
                Tên hiển thị trong FLARE:
                <input
                  value={importModelName}
                  onChange={(e) => setImportModelName(e.target.value)}
                  placeholder="Ví dụ: yolo11n-v7-retrained"
                  disabled={importing}
                />
              </label>
              <div className="cluster-actions" style={{ gap: "0.8rem", marginTop: "0.8rem" }}>
                <button
                  className="button primary"
                  type="button"
                  disabled={importing || !importModelName.trim()}
                  onClick={() => confirmImport(true)}
                  style={{ background: "var(--color-fire)", borderColor: "var(--color-fire)" }}
                >
                  {importing ? "Đang tải & kích hoạt..." : "Tải về & Kích hoạt dùng ngay"}
                </button>
                <button
                  className="button secondary"
                  type="button"
                  disabled={importing || !importModelName.trim()}
                  onClick={() => confirmImport(false)}
                >
                  {importing ? "Đang tải..." : "Chỉ lưu làm Candidate"}
                </button>
                <button
                  className="button secondary"
                  type="button"
                  disabled={importing}
                  onClick={() => setSelectedRun(null)}
                >
                  Hủy
                </button>
              </div>
            </div>
          )}

          {loadingRuns && runs.length === 0 ? (
            <p className="muted">Đang kết nối và tải danh sách lượt huấn luyện từ DagsHub...</p>
          ) : runs.length === 0 ? (
            <div className="empty-panel">
              <p>Chưa có lượt huấn luyện nào được ghi nhận trên DagsHub MLflow.</p>
              <p className="small muted">
                Sau khi huấn luyện mô hình trên Kaggle, hãy thêm đoạn mã sau vào cuối notebook để tự động đẩy mô hình lên DagsHub:
              </p>
              <details className="mt-2">
                <summary style={{ cursor: "pointer", color: "var(--color-fire)", fontWeight: 600 }}>
                  Xem mẫu code tích hợp Kaggle Notebook
                </summary>
                <div className="code-snippet-box">
{`# 1. Cài đặt MLflow trên Kaggle
!pip install -q mlflow

# 2. Cấu hình DagsHub MLflow
import os
import mlflow

os.environ['MLFLOW_TRACKING_USERNAME'] = '<TÊN_TÀI_KHOẢN_DAGSHUB>'
os.environ['MLFLOW_TRACKING_PASSWORD'] = '<TOKEN_HOẶC_MẬT_KHẨU_DAGSHUB>'
mlflow.set_tracking_uri('https://dagshub.com/nguyenthanhquyen145/Real_Time_Smoke_Fire_Detection_YOLO.mlflow')

# 3. Ghi kết quả sau khi train xong
with mlflow.start_run(run_name="yolo11n-kaggle-run-1"):
    mlflow.log_params({"imgsz": 832, "epochs": 100, "model": "yolo11n"})
    mlflow.log_metrics({
        "mAP50": 0.7492,
        "mAP50-95": 0.4226,
        "precision": 0.7683,
        "recall": 0.6796
    })
    mlflow.log_artifact("runs/detect/train/weights/best.pt", artifact_path="model")
    print("Đã tải mô hình lên DagsHub MLflow thành công!")`}
                </div>
              </details>
            </div>
          ) : (
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Lượt huấn luyện</th>
                    <th>Thời gian</th>
                    <th>Trạng thái</th>
                    <th>Metrics kiểm thử</th>
                    <th>Checkpoint</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {runs.map((run) => (
                    <tr key={run.run_id}>
                      <td>
                        <strong>{run.run_name}</strong>
                        <p className="small muted font-mono">{run.run_id.slice(0, 8)}</p>
                      </td>
                      <td>{run.start_time ? formatDate(run.start_time) : "—"}</td>
                      <td>
                        <span className={`status ${run.status.toLowerCase()}`}>
                          {run.status}
                        </span>
                      </td>
                      <td>
                        <div className="metric-tag-group">
                          {run.metrics.mAP50 !== undefined && (
                            <span className="metric-tag">
                              mAP50: <strong>{(run.metrics.mAP50 * 100).toFixed(1)}%</strong>
                            </span>
                          )}
                          {run.metrics["mAP50-95"] !== undefined && (
                            <span className="metric-tag">
                              mAP50-95: <strong>{(run.metrics["mAP50-95"] * 100).toFixed(1)}%</strong>
                            </span>
                          )}
                          {run.metrics.precision !== undefined && (
                            <span className="metric-tag">
                              P: <strong>{(run.metrics.precision * 100).toFixed(1)}%</strong>
                            </span>
                          )}
                          {run.metrics.recall !== undefined && (
                            <span className="metric-tag">
                              R: <strong>{(run.metrics.recall * 100).toFixed(1)}%</strong>
                            </span>
                          )}
                        </div>
                      </td>
                      <td>
                        {run.has_checkpoint ? (
                          <span className="status completed" title={run.checkpoint_path}>
                            {run.checkpoint_path.split("/").pop()}
                          </span>
                        ) : (
                          <span className="muted small">Không có .pt</span>
                        )}
                      </td>
                      <td>
                        <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
                          {run.is_imported ? (
                            <span className="status active">Đã đăng ký</span>
                          ) : run.has_checkpoint ? (
                            <button
                              className="button primary"
                              type="button"
                              disabled={importing && selectedRun?.run_id === run.run_id}
                              onClick={() => startImport(run)}
                              style={{ fontSize: "0.82rem", padding: "0.45rem 0.9rem" }}
                            >
                              Tải về &amp; Kích hoạt
                            </button>
                          ) : (
                            <span className="muted small">—</span>
                          )}
                          <button
                            className="button danger-outline"
                            type="button"
                            onClick={() => deleteMlflowRun(run.run_id, run.run_name)}
                            title="Xóa lượt chạy này trên DagsHub MLflow"
                            style={{ fontSize: "0.82rem", padding: "0.45rem 0.7rem" }}
                          >
                            Xóa
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === "retrain" && (
        <div className="retrain-panel">
          {/* 1. Trạng thái kết nối Kaggle & Dữ liệu Baseline */}
          <div className="retrain-header-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 260px), 1fr))", gap: "1rem", marginBottom: "1.2rem" }}>
            <div className="benchmark-card" style={{ margin: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "0.5rem" }}>
                <span
                  style={{
                    display: "inline-block",
                    width: 10,
                    height: 10,
                    borderRadius: "50%",
                    background: retrainStats?.kaggle_configured ? "var(--color-success)" : "var(--color-warning)",
                  }}
                />
                <h3 style={{ margin: 0, fontSize: "1.05rem" }}>Kết nối Kaggle Cloud GPU</h3>
              </div>
              <p className="small muted" style={{ margin: 0 }}>
                {retrainStats?.kaggle_configured ? (
                  <>
                    Đã cấu hình tài khoản Kaggle: <strong style={{ color: "#38bdf8" }}>{retrainStats.kaggle_username}</strong>. Sẵn sàng điều phối GPU T4/P100 từ xa.
                  </>
                ) : (
                  <>Chưa cấu hình KAGGLE_USERNAME hoặc KAGGLE_KEY trong file .env.</>
                )}
              </p>
            </div>

            <div className="benchmark-card" style={{ margin: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "0.5rem" }}>
                <span style={{ fontSize: "1.1rem" }}>🎯</span>
                <h3 style={{ margin: 0, fontSize: "1.05rem" }}>Mô hình khởi điểm (Baseline)</h3>
              </div>
              <p className="small muted" style={{ margin: 0 }}>
                Mô hình đang hoạt động: <strong style={{ color: "var(--color-fire)" }}>{retrainStats?.active_model_name}</strong>. Quá trình fine-tune sẽ kế thừa trọng số từ checkpoint này.
              </p>
            </div>
          </div>

          {/* 2. Thống kê kho dữ liệu phản hồi */}
          <div className="benchmark-card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem", marginBottom: "1rem" }}>
              <div>
                <h3 style={{ margin: "0 0 0.3rem 0" }}>Kho dữ liệu phản hồi đã kiểm duyệt</h3>
                <p className="small muted" style={{ margin: 0 }}>
                  Dữ liệu từ người dùng đã được Admin Model xác nhận toàn ảnh, sẵn sàng đưa vào Replay Buffer.
                </p>
              </div>
              <button className="button secondary" onClick={loadRetrainData} disabled={loadingRetrain}>
                {loadingRetrain ? "Đang tải..." : "Làm mới số liệu"}
              </button>
            </div>

            <div className="dataset-info-chips">
              <span className="dataset-chip">
                Tổng mẫu đã duyệt: <strong>{retrainStats?.accepted_total ?? 0} ảnh</strong>
              </span>
              <span className="dataset-chip" title="Ảnh không có lửa/khói (Background) giúp mô hình dập tắt báo động nhầm">
                Báo động nhầm (Hard Negatives): <strong>{retrainStats?.hard_negatives ?? 0} ảnh</strong>
              </span>
              <span className="dataset-chip" title="Ảnh có lửa/khói bị bỏ sót giúp mô hình tăng độ bao phủ (Recall)">
                Bỏ sót (Hard Positives): <strong>{retrainStats?.hard_positives ?? 0} ảnh ({retrainStats?.total_boxes ?? 0} boxes)</strong>
              </span>
              <span className="dataset-chip">
                Chờ duyệt: <strong>{retrainStats?.pending_reviews ?? 0} phản hồi</strong>
              </span>
            </div>
          </div>

          {/* 3. Bảng điều khiển kích hoạt huấn luyện trên Kaggle */}
          <div className="benchmark-card" style={{ borderLeft: "4px solid var(--color-primary)" }}>
            <h3 style={{ marginTop: 0, marginBottom: "0.4rem" }}>Kích hoạt huấn luyện trên Kaggle Cloud GPU</h3>
            <p className="small muted" style={{ marginBottom: "1.2rem" }}>
              Hệ thống sẽ tự động đóng gói dữ liệu phản hồi mới, sinh Notebook Continual Learning, kích hoạt container GPU trên Kaggle và tự động đẩy trọng số mới về DagsHub MLflow.
            </p>

            <div style={{ display: "flex", gap: "1.2rem", alignItems: "center", flexWrap: "wrap" }}>
              <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", margin: 0 }}>
                <span className="small muted">Số Epochs Fine-tuning:</span>
                <input
                  type="number"
                  min={5}
                  max={100}
                  value={retrainEpochs}
                  onChange={(e) => setRetrainEpochs(Number(e.target.value) || 25)}
                  style={{ width: "80px", padding: "0.4rem 0.6rem" }}
                  disabled={triggeringRetrain}
                />
              </label>

              <button
                className="button primary"
                type="button"
                disabled={
                  triggeringRetrain ||
                  !retrainStats?.kaggle_configured ||
                  (retrainStats?.accepted_total ?? 0) === 0
                }
                onClick={triggerRetrain}
                style={{ padding: "0.65rem 1.4rem" }}
              >
                {triggeringRetrain ? "Đang gửi lệnh sang Kaggle..." : "Bắt đầu huấn luyện lại trên Kaggle (GPU)"}
              </button>

              {(retrainStats?.accepted_total ?? 0) === 0 && (
                <span className="small muted" style={{ color: "var(--color-warning)" }}>
                  ⚠️ Cần duyệt ít nhất 1 phản hồi tại tab "Phản hồi sai" trước khi kích hoạt huấn luyện.
                </span>
              )}
            </div>

            {(notice.message || notice.error) && (
              <div style={{ marginTop: "0.9rem" }}>
                <Notice message={notice.message} error={notice.error} />
              </div>
            )}
          </div>

          {/* 4. Tiến trình & Lịch sử các lần Retrain */}
          <div className="benchmark-card">
            <h3 style={{ marginTop: 0, marginBottom: "0.5rem" }}>Lịch sử &amp; Tiến trình huấn luyện từ xa</h3>
            {retrainRuns.length === 0 ? (
              <p className="muted small">Chưa có lượt huấn luyện lại nào. Hãy bấm nút phía trên để kích hoạt lượt đầu tiên.</p>
            ) : (
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Mã lượt chạy</th>
                      <th>Mô hình cơ sở</th>
                      <th>Mẫu feedback</th>
                      <th>Thời gian</th>
                      <th>Trạng thái Kaggle</th>
                      <th>Hành động</th>
                    </tr>
                  </thead>
                  <tbody>
                    {retrainRuns.map((r) => (
                      <tr key={r.id}>
                        <td>
                          <strong>{r.kernel_slug}</strong>
                          <p className="small muted font-mono">{r.id.slice(0, 8)}</p>
                        </td>
                        <td>{r.base_model_name}</td>
                        <td>
                          <strong>{r.feedback_count}</strong> ảnh
                        </td>
                        <td>{formatDate(r.created_at)}</td>
                        <td>
                          <span className={`status ${r.status === "completed" ? "completed" : r.status === "failed" ? "failed" : "running"}`}>
                            {r.kaggle_status ? r.kaggle_status.toUpperCase() : r.status.toUpperCase()}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: "flex", gap: "0.5rem" }}>
                            <a
                              href={r.kaggle_url}
                              target="_blank"
                              rel="noreferrer"
                              className="button secondary small"
                              style={{ padding: "0.3rem 0.6rem", fontSize: "0.8rem" }}
                            >
                              Xem trên Kaggle ↗
                            </a>
                            {r.status === "completed" && (
                              <button
                                className="button primary small"
                                style={{ padding: "0.3rem 0.6rem", fontSize: "0.8rem" }}
                                onClick={() => setTab("mlflow")}
                              >
                                Tải từ MLflow ➔
                              </button>
                            )}
                            {r.status !== "running" && r.status !== "queued" && (
                              <button
                                className="button danger-outline small"
                                type="button"
                                onClick={() => deleteRetrainRun(r.id)}
                                title="Xóa bản ghi huấn luyện này"
                                style={{ padding: "0.3rem 0.6rem", fontSize: "0.8rem" }}
                              >
                                Xóa
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "versions" && (
        <div className="versions-panel">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.2rem" }}>
            <div>
              <h2>Danh sách phiên bản trong hệ thống</h2>
              <p className="muted small">Quản lý kích hoạt mô hình chính hoặc rollback về các phiên bản trước.</p>
            </div>
            <button className="button secondary" onClick={loadDbModels} disabled={loadingDbModels}>
              {loadingDbModels ? "Đang tải..." : "Làm mới"}
            </button>
          </div>

          <div className="version-list">
            {dbModels.map((model) => (
              <article key={model.id} className="version-row">
                <div style={{ flex: 1 }}>
                  <div className="split-title">
                    <h3>{model.name}</h3>
                    <span className={`status ${model.status}`}>
                      {model.status === "active" ? "ĐANG SỬ DỤNG" : model.status === "candidate" ? "ỨNG VIÊN" : "LƯU TRỮ"}
                    </span>
                  </div>
                  <p className="muted small">
                    Tạo: {formatDate(model.created_at)}
                    {model.activated_at && ` · Kích hoạt: ${formatDate(model.activated_at)}`} · 
                    SHA256: {model.sha256.slice(0, 14)}...
                  </p>
                  <details style={{ marginTop: "0.6rem" }}>
                    <summary style={{ cursor: "pointer", color: "var(--color-fire)", fontSize: "0.85rem", fontWeight: 600 }}>
                      Xem báo cáo metrics
                    </summary>
                    <pre style={{ background: "var(--bg-surface-subtle)", padding: "0.8rem", borderRadius: "var(--radius-sm)", marginTop: "0.5rem", fontSize: "0.8rem" }}>
                      {JSON.stringify(model.metrics, null, 2)}
                    </pre>
                  </details>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginLeft: "1rem" }}>
                  {model.status === "active" ? (
                    <span className="status completed" style={{ padding: "0.45rem 1rem" }}>
                      ● Đang chạy
                    </span>
                  ) : (
                    <>
                      <button
                        className="button secondary"
                        disabled={activatingId === model.id}
                        onClick={() => activateModel(model)}
                      >
                        {activatingId === model.id
                          ? "Đang kích hoạt..."
                          : model.status === "retired"
                          ? "Rollback về bản này"
                          : "Kích hoạt làm bản chính"}
                      </button>
                      <button
                        className="button danger-outline"
                        type="button"
                        onClick={() => deleteDbModel(model.id, model.name)}
                        title="Xóa phiên bản này"
                      >
                        Xóa
                      </button>
                    </>
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {tab === "benchmark" && (
        <div className="benchmark-panel">
          {/* 1. Trạng thái tập dữ liệu kiểm thử */}
          <div className={`benchmark-card dataset-banner ${datasetStatus?.is_ready ? "ready" : ""}`}>
            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "0.4rem" }}>
                <span
                  style={{
                    display: "inline-block",
                    width: 10,
                    height: 10,
                    borderRadius: "50%",
                    background: datasetStatus?.is_ready ? "var(--color-success)" : "var(--color-warning)",
                  }}
                />
                <h3 style={{ margin: 0, fontSize: "1.15rem" }}>
                  {datasetStatus?.is_ready
                    ? "Tập dữ liệu Golden Test đã sẵn sàng"
                    : "Chưa nạp đủ ảnh/nhãn vào tập Golden Test"}
                </h3>
              </div>

              <p className="muted small" style={{ margin: 0 }}>
                {datasetStatus?.is_ready ? (
                  <>
                    Phát hiện <strong>{datasetStatus.images_count}</strong> ảnh (khuyến nghị ~{datasetStatus.recommended_count}) và{" "}
                    <strong>{datasetStatus.labels_count}</strong> file nhãn YOLO. Đã sẵn sàng để chạy đánh giá benchmark tự động.
                  </>
                ) : (
                  <>
                    Hệ thống đã chuẩn bị sẵn thư mục. Hãy copy toàn bộ ảnh test vào{" "}
                    <code style={{ color: "#38bdf8" }}>data/test_benchmark/images</code> và file nhãn vào{" "}
                    <code style={{ color: "#38bdf8" }}>data/test_benchmark/labels</code>.
                  </>
                )}
              </p>

              <div className="dataset-info-chips">
                <span className="dataset-chip">
                  Ảnh: <strong>{datasetStatus?.images_count ?? 0}</strong>
                </span>
                <span className="dataset-chip">
                  Nhãn: <strong>{datasetStatus?.labels_count ?? 0}</strong>
                </span>
                <span className="dataset-chip">
                  Dung lượng: <strong>{datasetStatus?.total_mb ?? 0} MB</strong>
                </span>
                <span className="dataset-chip" title={datasetStatus?.folder_path}>
                  Thư mục: <span style={{ opacity: 0.8 }}>data/test_benchmark</span>
                </span>
              </div>
            </div>

            <button
              className="button secondary"
              type="button"
              disabled={loadingDataset}
              onClick={loadDataset}
              style={{ whiteSpace: "nowrap" }}
            >
              {loadingDataset ? "Đang quét..." : "Làm mới dữ liệu"}
            </button>
          </div>

          {/* 2. Điều khiển kích hoạt Benchmark */}
          <div className="benchmark-card">
            <h3 style={{ marginTop: 0, marginBottom: "0.5rem" }}>Khởi chạy đánh giá mô hình</h3>
            <p className="muted small" style={{ marginBottom: "1.2rem" }}>
              Đánh giá tự động Precision, Recall, mAP50, mAP50-95 và thời gian suy luận (latency) trên tập test chuẩn.
            </p>

            <div className="benchmark-trigger-row">
              <select
                className="benchmark-select"
                value={selectedBenchmarkModel}
                onChange={(e) => setSelectedBenchmarkModel(e.target.value)}
              >
                <option value="">-- Chọn mô hình cần kiểm định --</option>
                {dbModels.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} {m.status === "active" ? "(ĐANG HOẠT ĐỘNG)" : m.status === "candidate" ? "(Ứng viên)" : "(Lưu trữ)"}
                  </option>
                ))}
              </select>

              <button
                className="button primary"
                type="button"
                disabled={!selectedBenchmarkModel || !datasetStatus?.is_ready || runningBenchmarkId !== null}
                onClick={triggerBenchmark}
                style={{ padding: "0.65rem 1.4rem" }}
              >
                {runningBenchmarkId
                  ? "Đang khởi chạy..."
                  : !datasetStatus?.is_ready
                  ? "Cần nạp tập test trước"
                  : "Bắt đầu kiểm định trên tập test"}
              </button>
            </div>
          </div>

          {/* 3. Bảng so sánh Đối sánh Side-by-Side (nếu có kết quả so sánh) */}
          {comparison && (
            <div className="comparison-box">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "0.75rem", marginBottom: "1rem" }}>
                <div>
                  <span className="eyebrow" style={{ color: "var(--color-fire)", fontWeight: 700 }}>
                    KẾT QUẢ ĐỐI SÁNH TRỰC DIỆN
                  </span>
                  <h2 style={{ margin: "0.3rem 0" }}>
                    {comparison.candidate.name} <span style={{ opacity: 0.5, fontWeight: 400 }}>vs</span> {comparison.base.name} (Active)
                  </h2>
                </div>
                <button className="text-button" onClick={() => setComparison(null)}>
                  Đóng đối sánh
                </button>
              </div>

              <div className={`comparison-verdict-banner ${comparison.comparison.verdict}`}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                  <strong style={{ fontSize: "1.05rem" }}>{comparison.comparison.verdict_text}</strong>
                </div>
                {comparison.comparison.verdict === "improved" && (
                  <button
                    className="button primary"
                    onClick={() => {
                      const cand = dbModels.find((m) => m.id === comparison.candidate.id);
                      if (cand) void activateModel(cand);
                    }}
                    style={{ fontSize: "0.85rem", padding: "0.4rem 1rem" }}
                  >
                    Kích hoạt mô hình này ngay
                  </button>
                )}
              </div>

              {/* Bảng so sánh tổng thể */}
              <div className="table-scroll" style={{ marginBottom: "1.5rem" }}>
                <table>
                  <thead>
                    <tr>
                      <th>Chỉ số</th>
                      <th>Mô hình cơ sở (Active)</th>
                      <th>Mô hình ứng viên (Candidate)</th>
                      <th>Chênh lệch</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td><strong>mAP@0.5</strong></td>
                      <td>{(comparison.comparison.overall.map50.base * 100).toFixed(1)}%</td>
                      <td><strong>{(comparison.comparison.overall.map50.candidate * 100).toFixed(1)}%</strong></td>
                      <td>
                        <span className={`delta-badge ${comparison.comparison.overall.map50.delta > 0 ? "positive" : comparison.comparison.overall.map50.delta < 0 ? "negative" : "neutral"}`}>
                          {comparison.comparison.overall.map50.delta > 0 ? "+" : ""}
                          {(comparison.comparison.overall.map50.delta * 100).toFixed(1)}% ({comparison.comparison.overall.map50.pct > 0 ? "+" : ""}{comparison.comparison.overall.map50.pct}%)
                        </span>
                      </td>
                    </tr>
                    <tr>
                      <td><strong>mAP@0.5:0.95</strong></td>
                      <td>{(comparison.comparison.overall.map50_95.base * 100).toFixed(1)}%</td>
                      <td><strong>{(comparison.comparison.overall.map50_95.candidate * 100).toFixed(1)}%</strong></td>
                      <td>
                        <span className={`delta-badge ${comparison.comparison.overall.map50_95.delta > 0 ? "positive" : comparison.comparison.overall.map50_95.delta < 0 ? "negative" : "neutral"}`}>
                          {comparison.comparison.overall.map50_95.delta > 0 ? "+" : ""}
                          {(comparison.comparison.overall.map50_95.delta * 100).toFixed(1)}%
                        </span>
                      </td>
                    </tr>
                    <tr>
                      <td><strong>Độ chính xác (Precision)</strong></td>
                      <td>{(comparison.comparison.overall.precision.base * 100).toFixed(1)}%</td>
                      <td>{(comparison.comparison.overall.precision.candidate * 100).toFixed(1)}%</td>
                      <td>
                        <span className={`delta-badge ${comparison.comparison.overall.precision.delta > 0 ? "positive" : comparison.comparison.overall.precision.delta < 0 ? "negative" : "neutral"}`}>
                          {comparison.comparison.overall.precision.delta > 0 ? "+" : ""}
                          {(comparison.comparison.overall.precision.delta * 100).toFixed(1)}%
                        </span>
                      </td>
                    </tr>
                    <tr>
                      <td><strong>Độ nhạy (Recall)</strong></td>
                      <td>{(comparison.comparison.overall.recall.base * 100).toFixed(1)}%</td>
                      <td>{(comparison.comparison.overall.recall.candidate * 100).toFixed(1)}%</td>
                      <td>
                        <span className={`delta-badge ${comparison.comparison.overall.recall.delta > 0 ? "positive" : comparison.comparison.overall.recall.delta < 0 ? "negative" : "neutral"}`}>
                          {comparison.comparison.overall.recall.delta > 0 ? "+" : ""}
                          {(comparison.comparison.overall.recall.delta * 100).toFixed(1)}%
                        </span>
                      </td>
                    </tr>
                    <tr>
                      <td><strong>Độ trễ suy luận (ms/frame)</strong></td>
                      <td>{comparison.comparison.overall.speed_ms.base} ms</td>
                      <td>{comparison.comparison.overall.speed_ms.candidate} ms</td>
                      <td>
                        <span className={`delta-badge ${comparison.comparison.overall.speed_ms.delta < 0 ? "positive" : "neutral"}`}>
                          {comparison.comparison.overall.speed_ms.delta > 0 ? "+" : ""}
                          {comparison.comparison.overall.speed_ms.delta} ms
                        </span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Bảng so sánh từng lớp Khói & Lửa */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))", gap: "1rem" }}>
                <div style={{ background: "var(--bg-surface-subtle)", padding: "1rem", borderRadius: "var(--radius-md)", border: "1px solid rgba(56, 189, 248, 0.3)" }}>
                  <h4 style={{ margin: "0 0 0.5rem 0", color: "var(--color-smoke)" }}>LỚP KHÓI (Smoke)</h4>
                  <div style={{ fontSize: "0.88rem", display: "flex", flexDirection: "column", gap: "0.35rem" }}>
                    <div>mAP50: <strong>{(comparison.comparison.classes.khoi.candidate.map50 * 100).toFixed(1)}%</strong> <span className="muted">(cũ: {(comparison.comparison.classes.khoi.base.map50 * 100).toFixed(1)}%)</span></div>
                    <div>Precision: <strong>{(comparison.comparison.classes.khoi.candidate.precision * 100).toFixed(1)}%</strong></div>
                    <div>Recall: <strong>{(comparison.comparison.classes.khoi.candidate.recall * 100).toFixed(1)}%</strong></div>
                  </div>
                </div>

                <div style={{ background: "var(--bg-surface-subtle)", padding: "1rem", borderRadius: "var(--radius-md)", border: "1px solid rgba(255, 74, 31, 0.3)" }}>
                  <h4 style={{ margin: "0 0 0.5rem 0", color: "var(--color-fire)" }}>LỚP LỬA (Fire)</h4>
                  <div style={{ fontSize: "0.88rem", display: "flex", flexDirection: "column", gap: "0.35rem" }}>
                    <div>mAP50: <strong>{(comparison.comparison.classes.lua.candidate.map50 * 100).toFixed(1)}%</strong> <span className="muted">(cũ: {(comparison.comparison.classes.lua.base.map50 * 100).toFixed(1)}%)</span></div>
                    <div>Precision: <strong>{(comparison.comparison.classes.lua.candidate.precision * 100).toFixed(1)}%</strong></div>
                    <div>Recall: <strong>{(comparison.comparison.classes.lua.candidate.recall * 100).toFixed(1)}%</strong></div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 4. Lịch sử các lần Benchmark */}
          <div className="benchmark-card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem", marginBottom: "1rem" }}>
              <div>
                <h3 style={{ margin: 0 }}>Lịch sử các đợt kiểm định</h3>
                <p className="muted small" style={{ margin: 0 }}>Danh sách các lần chạy benchmark trên tập dữ liệu kiểm thử.</p>
              </div>
              <button className="button secondary" onClick={loadBenchmarks} disabled={loadingBenchmarks}>
                {loadingBenchmarks ? "Đang tải..." : "Làm mới lịch sử"}
              </button>
            </div>

            {benchmarks.length === 0 ? (
              <p className="muted" style={{ padding: "1.5rem 0", textAlign: "center" }}>
                Chưa có lượt kiểm định nào. Hãy chọn một mô hình ở trên và bấm "Bắt đầu kiểm định".
              </p>
            ) : (
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Mô hình</th>
                      <th>Thời gian</th>
                      <th>Trạng thái</th>
                      <th>Số ảnh test</th>
                      <th>mAP@0.5</th>
                      <th>mAP@0.5:0.95</th>
                      <th>FPS</th>
                      <th>Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {benchmarks.map((b) => (
                      <tr key={b.id}>
                        <td>
                          <strong>{b.model_name || "Mô hình #" + b.model_version_id.slice(0, 8)}</strong>
                        </td>
                        <td>{formatDate(b.created_at)}</td>
                        <td>
                          <span className={`status ${b.status === "completed" ? "completed" : b.status === "failed" ? "failed" : "running"}`}>
                            {b.status === "completed" ? "● Hoàn tất" : b.status === "failed" ? "● Thất bại" : "● Đang đánh giá..."}
                          </span>
                        </td>
                        <td>{b.image_count || b.metrics_summary?.dataset_info?.image_count || "—"}</td>
                        <td>
                          {b.metrics_summary?.overall?.map50 !== undefined ? (
                            <strong style={{ color: "var(--color-fire)" }}>
                              {(b.metrics_summary.overall.map50 * 100).toFixed(1)}%
                            </strong>
                          ) : "—"}
                        </td>
                        <td>
                          {b.metrics_summary?.overall?.map50_95 !== undefined ? (
                            `${(b.metrics_summary.overall.map50_95 * 100).toFixed(1)}%`
                          ) : "—"}
                        </td>
                        <td>
                          {b.metrics_summary?.speed?.fps ? `${b.metrics_summary.speed.fps} fps` : "—"}
                        </td>
                        <td>
                          <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
                            {b.status === "completed" && (
                              <button
                                className="text-button"
                                disabled={comparingCandidateId === b.model_version_id}
                                onClick={() => compareWithActive(b.model_version_id)}
                              >
                                {comparingCandidateId === b.model_version_id ? "Đang đối sánh..." : "So sánh với Active"}
                              </button>
                            )}
                            {b.status === "failed" && (
                              <span className="small danger-text" title={b.error_message || ""}>
                                {b.error_message ? b.error_message.slice(0, 24) + "..." : "Lỗi"}
                              </span>
                            )}
                            <button
                              className="text-button danger-text"
                              onClick={() => deleteBenchmark(b.id)}
                              title="Xóa lượt kiểm định này"
                              style={{ marginLeft: "auto", fontSize: "0.82rem" }}
                            >
                              Xóa
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "manual" && (
        <form className="candidate-form stack-form" onSubmit={submitManual}>
          <label>
            Tên phiên bản
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
              placeholder="Ví dụ: yolo11n-v7-candidate"
            />
          </label>
          <label>
            Checkpoint .pt
            <input
              type="file"
              accept=".pt"
              onChange={(event) => setFile(event.target.files?.[0] || null)}
              required
            />
          </label>
          <label>
            Báo cáo metrics dạng JSON
            <textarea
              value={metrics}
              onChange={(event) => setMetrics(event.target.value)}
              rows={9}
              required
              placeholder='{"test_mAP50": 0.75, "negative_video_false_events": 0}'
            />
          </label>
          <p className="small muted">
            Bao gồm kết quả trên video âm tính và độ trễ cảnh báo. Bạn có thể kích hoạt tại tab "Phiên bản & Rollback".
          </p>
          <button className="button primary" disabled={busy}>
            {busy ? "Đang tải..." : "Đăng ký ứng viên"}
          </button>
        </form>
      )}
    </div>
  );
}



export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [area, setArea] = useState<Area>("home");

  // Quản lý theme (sáng / tối) - Mặc định chế độ sáng theo yêu cầu giao diện tươi sáng hiện đại
  const [theme, setTheme] = useState<"dark" | "light">(() => {
    const saved = localStorage.getItem("flare_theme");
    return saved === "light" || saved === "dark" ? saved : "light";
  });

  // Quản lý ngôn ngữ (Tiếng Việt / English)
  const [lang, setLang] = useState<Language>(() => {
    const saved = localStorage.getItem("flare_lang");
    return saved === "en" || saved === "vi" ? saved : "vi";
  });

  // Quản lý Auth Modal nổi mờ
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<"login" | "register">("login");
  const [pendingTargetArea, setPendingTargetArea] = useState<Area | null>(null);
  const [targetFeatureName, setTargetFeatureName] = useState<string>("");

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("flare_theme", theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute("lang", lang);
    localStorage.setItem("flare_lang", lang);
  }, [lang]);

  function toggleTheme() {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }

  function toggleLang() {
    setLang((prev) => (prev === "vi" ? "en" : "vi"));
  }

  useEffect(() => {
    api<User>("/api/auth/me")
      .then((value) => {
        setUser(value);
        // Khi vào web, ưu tiên hiển thị ở Trang chủ (giới thiệu tính năng)
        setArea("home");
      })
      .catch(() => undefined)
      .finally(() => setLoading(false));

    const resetRestoredPage = (event: PageTransitionEvent) => {
      if (event.persisted) window.location.reload();
    };
    window.addEventListener("pageshow", resetRestoredPage);
    return () => window.removeEventListener("pageshow", resetRestoredPage);
  }, []);

  // Đồng bộ phân quyền người dùng (Role-Based Access Control) & Tách biệt lịch sử chat theo tài khoản cho Flare AI Chatbot Widget
  useEffect(() => {
    const role = user
      ? user.roles.includes("admin_ops")
        ? "admin_ops"
        : user.roles.includes("admin_model")
          ? "admin_model"
          : user.roles.includes("user")
            ? "user"
            : "guest"
      : "guest";
    const userId = user ? (user.id || user.username) : null;

    const applyRole = () => {
      const w = window.FlareChatWidget || (window as any).flareWidget || (window as any).flareWidgetInstance;
      if (w && typeof w.setRole === "function") {
        w.setRole(role, userId);
        return true;
      }
      return false;
    };

    window.FlareChatWidgetConfig = {
      ...window.FlareChatWidgetConfig,
      role,
      userId,
    };

    applyRole();
    const t1 = setTimeout(applyRole, 250);
    const t2 = setTimeout(applyRole, 800);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [user]);

  // Lắng nghe và điều phối các hành động tương tác hệ thống (UI Actions) từ Flare AI Chatbot
  useEffect(() => {
    const handleFlareAction = (event: Event) => {
      const customEvent = event as CustomEvent;
      const detail = customEvent.detail || {};
      const action = detail.action;
      const params = detail.params || {};

      if (!user) {
        if (action === "NAVIGATE" && params.tab) {
          setPendingTargetArea(params.tab as Area);
          setAuthModalOpen(true);
        }
        return;
      }

      if (action === "NAVIGATE") {
        const targetTab = params.tab as Area;
        if (targetTab) {
          setArea(targetTab);
        }
      } else if (action === "ADD_CAMERA") {
        (window as any).__flarePendingCamera = params;
        setArea("cameras");
        window.dispatchEvent(new CustomEvent("flare-camera-modal-open", { detail: params }));
      } else if (action === "TOGGLE_WEBCAM") {
        setArea("realtime");
        if (params.state === "start") {
          (window as any).__flareAutoStartWebcam = true;
        }
        window.dispatchEvent(new CustomEvent("flare-webcam-toggle", { detail: params }));
      } else if (action === "CONNECT_ZALO") {
        setArea("profile");
      }
    };

    window.addEventListener("flare-action", handleFlareAction);
    return () => {
      window.removeEventListener("flare-action", handleFlareAction);
    };
  }, [user]);

  async function logout() {
    await api("/api/auth/logout", { method: "POST" });
    setUser(null);
    setArea("home");
    const w = window.FlareChatWidget || (window as any).flareWidget || (window as any).flareWidgetInstance;
    if (w && typeof w.setRole === "function") {
      w.setRole("guest", null);
    }
  }

  if (loading) {
    return (
      <div className="loading-page">
        <Brand />
        <p>Đang mở hệ thống an toàn FLARE...</p>
      </div>
    );
  }

  return (
    <div className="flare-layout-root">
      {/* 1. Header Thanh điều hướng ngang ghim cố định trên đầu trang */}
      <TopNavbar
        user={user}
        currentArea={area}
        onSelectArea={(newArea) => {
          setArea(newArea);
        }}
        theme={theme}
        onToggleTheme={toggleTheme}
        lang={lang}
        onToggleLang={toggleLang}
        onOpenAuthModal={(intentArea, featureName) => {
          setAuthModalMode("login");
          setPendingTargetArea(intentArea || null);
          setTargetFeatureName(featureName || "");
          setAuthModalOpen(true);
        }}
        onLogout={logout}
      />

      {/* 2. Vùng hiển thị nội dung chính */}
      <main className="flare-main-content">
        {(!user || area === "home") && (
          <LandingPageView
            user={user}
            lang={lang}
            onNavigateToFeature={(targetArea, featureTitle) => {
              if (user) {
                setArea(targetArea);
                window.scrollTo({ top: 0, behavior: "smooth" });
              } else {
                setAuthModalMode("login");
                setPendingTargetArea(targetArea);
                setTargetFeatureName(featureTitle);
                setAuthModalOpen(true);
              }
            }}
          />
        )}

        {user && area === "videos" && !user.roles.some((role) => role.startsWith("admin_")) && <VideosView />}
        {user && area === "realtime" && !user.roles.some((role) => role.startsWith("admin_")) && <RealtimeView />}
        {user && area === "cameras" && !user.roles.some((role) => role.startsWith("admin_")) && <CamerasView />}
        {user && area === "profile" && !user.roles.some((role) => role.startsWith("admin_")) && <ProfileView />}
        {user && area === "events" && <EventsView />}
        {user && area === "jobs" && <AdminJobsView />}
        {user && area === "accounts" && <AccountsView />}
        {user && area === "versions" && <VersionsView />}
        {user && area === "reviews" && <ReviewsView />}
        {user && area === "candidates" && <CandidatesView />}
      </main>

      {/* 3. Chân trang Footer */}
      <Footer lang={lang} />

      {/* 4. Auth Modal (Đăng nhập / Đăng ký nổi mờ trên nền) */}
      <AuthModal
        isOpen={authModalOpen}
        initialMode={authModalMode}
        targetFeatureName={targetFeatureName}
        lang={lang}
        onClose={() => setAuthModalOpen(false)}
        onLoginSuccess={(loggedInUser) => {
          setUser(loggedInUser);
          if (pendingTargetArea && pendingTargetArea !== "home") {
            setArea(pendingTargetArea);
            setPendingTargetArea(null);
          } else {
            setArea(homeArea(loggedInUser));
          }
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
      />
    </div>
  );
}
