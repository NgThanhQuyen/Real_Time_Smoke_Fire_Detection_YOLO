/**
 * ==============================================================================
 * HỆ THỐNG PHÁT HIỆN KHÓI & LỬA THỜI GIAN THỰC (FLARE - REAL-TIME SMOKE & FIRE)
 * File: frontend/src/LandingPageView.tsx
 * Mô tả: Trang giới thiệu sản phẩm (Landing Page) hiện đại chuẩn công nghiệp:
 *        - Hero Section giới thiệu Mascot FLARE, công nghệ YOLO11, độ trễ thấp <50ms.
 *        - Giới thiệu các tính năng cốt lõi (Core Features), luồng hoạt động (Workflow),
 *          và hướng dẫn an toàn phòng cháy chữa cháy tích hợp Trợ lý AI.
 * ==============================================================================
 */

import type { Area, User } from "./types";
import type { Language } from "./i18n";
import { translations } from "./i18n";

interface LandingPageViewProps {
  user: User | null;
  onNavigateToFeature: (area: Area, featureTitle: string) => void;
  onOpenChatbot?: () => void;
  lang?: Language;
}

export function LandingPageView({
  user,
  onNavigateToFeature,
  onOpenChatbot,
  lang = "vi",
}: LandingPageViewProps) {
  const t = translations[lang] || translations.vi;

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  const handleChatbotClick = () => {
    if (onOpenChatbot) {
      onOpenChatbot();
    } else {
      const w = window.FlareChatWidget || (window as any).flareWidget || (window as any).flareWidgetInstance;
      if (w && typeof w.open === "function") {
        w.open();
      } else {
        const btn = document.querySelector("#flare-chat-bubble, .flare-chat-bubble, [aria-label*='Bé Lửa'], [aria-label*='trợ lý']") as HTMLElement;
        if (btn) btn.click();
      }
    }
  };

  return (
    <div className="landing-shell">
      {/* ========================================================
          1. HERO SECTION
          ======================================================== */}
      <section className="landing-hero" id="sec-hero">
        <div className="hero-glow-1" aria-hidden="true"></div>
        <div className="hero-glow-2" aria-hidden="true"></div>
        <div className="hero-container">
          <div className="hero-badge">
            <span className="pulse-dot"></span>
            <span>{t.hero_badge}</span>
          </div>

          <h1 className="hero-headline">
            {t.hero_title_prefix} <span className="gradient-fire">{t.hero_title_highlight}</span>
          </h1>

          <p className="hero-subtext">{t.hero_desc}</p>

          <div className="hero-cta-group">
            <button
              type="button"
              className="cta-primary-btn"
              onClick={() => onNavigateToFeature("realtime", lang === "vi" ? "Webcam trực tiếp" : "Live Webcam")}
            >
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="5 3 19 12 5 21 5 3"/>
              </svg>
              <span>{user ? t.hero_cta_primary_auth : t.hero_cta_primary}</span>
            </button>

            <button
              type="button"
              className="cta-secondary-btn"
              onClick={() => scrollToSection("sec-webcam")}
            >
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="5" x2="12" y2="19"/>
                <polyline points="19 12 12 19 5 12"/>
              </svg>
              <span>{t.hero_cta_secondary}</span>
            </button>
          </div>

          {/* Metrics bar - Chỉ số chuẩn thực tế từ quá trình huấn luyện & đánh giá */}
          <div className="hero-metrics-bar">
            <div className="metric-box">
              <span className="metric-val">&lt; 50ms</span>
              <span className="metric-lbl">{t.metric_latency}</span>
            </div>
            <div className="metric-divider"></div>
            <div className="metric-box">
              <span className="metric-val">79.7%</span>
              <span className="metric-lbl">{t.metric_map50}</span>
            </div>
            <div className="metric-divider"></div>
            <div className="metric-box">
              <span className="metric-val">24/7</span>
              <span className="metric-lbl">{t.metric_uptime}</span>
            </div>
            <div className="metric-divider"></div>
            <div className="metric-box">
              <span className="metric-val">0s</span>
              <span className="metric-lbl">{t.metric_zalo}</span>
            </div>
          </div>

          {/* Interactive Hero Visual Showcase */}
          <div className="hero-mockup-wrapper">
            <div className="mockup-frame">
              <div className="mockup-header-bar">
                <div className="mockup-dots">
                  <span className="dot dot-red"></span>
                  <span className="dot dot-yellow"></span>
                  <span className="dot dot-green"></span>
                </div>
                <div className="mockup-stream-title">
                  <span className="live-pill">LIVE</span>
                  <span>{t.mockup_cam_title}</span>
                </div>
                <div className="mockup-telemetry">
                  <span className="fps-tag">30 FPS</span>
                  <span className="latency-tag">41.8 ms</span>
                </div>
              </div>

              <div className="mockup-body">
                <div className="mockup-scene">
                  <div className="simulated-overlay">
                    {/* Bounding box Lửa */}
                    <div className="sim-box fire-box">
                      <span className="sim-tag fire-tag">lua: 0.94</span>
                    </div>
                    {/* Bounding box Khói */}
                    <div className="sim-box smoke-box">
                      <span className="sim-tag smoke-tag">khoi: 0.88</span>
                    </div>
                  </div>

                  <div className="mockup-status-strip">
                    <div className="status-indicator-left">
                      <span className="status-bullet alert"></span>
                      <strong>{t.mockup_fire_detected}</strong>
                      <span className="status-timer">{t.mockup_frames_confirm}</span>
                    </div>
                    <div className="status-indicator-right">
                      <span className="zalo-notif-pill">
                        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
                        {t.mockup_zalo_sent}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================
          2. FEATURE 01: WEBCAM LAPTOP
          ======================================================== */}
      <section className="landing-feature-section" id="sec-webcam">
        <div className="feature-container">
          <div className="feature-grid">
            <div className="feature-content-col">
              <div className="feature-eyebrow">
                <span className="feature-number-badge">{t.f1_badge_num}</span>
                <span className="feature-category">{t.f1_badge_cat}</span>
              </div>
              <h2 className="feature-title">
                {t.f1_title} <span className="gradient-fire">{t.f1_title_hl}</span>
              </h2>
              <p className="feature-desc">{t.f1_desc}</p>

              <div className="feature-checklist">
                <div className="check-item">
                  <div className="check-icon">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                  </div>
                  <div>
                    <strong>{t.f1_p1_title}</strong>
                    <p>{t.f1_p1_desc}</p>
                  </div>
                </div>

                <div className="check-item">
                  <div className="check-icon">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                  </div>
                  <div>
                    <strong>{t.f1_p2_title}</strong>
                    <p>{t.f1_p2_desc}</p>
                  </div>
                </div>

                <div className="check-item">
                  <div className="check-icon">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                  </div>
                  <div>
                    <strong>{t.f1_p3_title}</strong>
                    <p>{t.f1_p3_desc}</p>
                  </div>
                </div>
              </div>

              <div className="feature-action-row">
                <button
                  type="button"
                  className="feature-cta-btn"
                  onClick={() => onNavigateToFeature("realtime", lang === "vi" ? "Webcam trực tiếp" : "Live Webcam")}
                >
                  <span>{t.f1_cta}</span>
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 18 15 12 9 6"/></svg>
                </button>
              </div>
            </div>

            <div className="feature-visual-col">
              <div className="visual-card-frame">
                <div className="visual-card-header">
                  <span className="visual-tag live">WEBCAM ACTIVE</span>
                  <span className="visual-stat">YOLO11n · 640x640</span>
                </div>
                <div className="visual-preview-box webcam-bg">
                  <div className="dual-view-hint">
                    <span className="hint-pill">{lang === "vi" ? "Luồng gốc: 30 FPS" : "Feed: 30 FPS"}</span>
                    <span className="hint-pill alert">{lang === "vi" ? "Luồng AI: Bounding Box" : "AI Feed: Box"}</span>
                  </div>
                  <div className="radar-circle"></div>
                </div>
                <div className="visual-card-footer">
                  <div className="mini-meta">
                    <span className="meta-label">{lang === "vi" ? "Mô hình AI:" : "AI Model:"}</span>
                    <span className="meta-val">YOLO11n</span>
                  </div>
                  <div className="mini-meta">
                    <span className="meta-label">{lang === "vi" ? "Độ phân giải:" : "Resolution:"}</span>
                    <span className="meta-val">1280 x 720 px</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================
          3. FEATURE 02: CCTV / IP CAMERA & SMARTPHONE
          ======================================================== */}
      <section className="landing-feature-section alt-bg" id="sec-camera">
        <div className="feature-container">
          <div className="feature-grid reverse">
            <div className="feature-content-col">
              <div className="feature-eyebrow">
                <span className="feature-number-badge">{t.f2_badge_num}</span>
                <span className="feature-category">{t.f2_badge_cat}</span>
              </div>
              <h2 className="feature-title">
                {t.f2_title} <span className="gradient-smoke">{t.f2_title_hl}</span>
              </h2>
              <p className="feature-desc">{t.f2_desc}</p>

              <div className="camera-step-list">
                <div className="camera-step-card">
                  <div className="step-num">1</div>
                  <div className="step-body">
                    <strong>{t.f2_s1_title}</strong>
                    <p>{t.f2_s1_desc}</p>
                  </div>
                </div>

                <div className="camera-step-card">
                  <div className="step-num">2</div>
                  <div className="step-body">
                    <strong>{t.f2_s2_title}</strong>
                    <p>{t.f2_s2_desc}</p>
                  </div>
                </div>

                <div className="camera-step-card">
                  <div className="step-num">3</div>
                  <div className="step-body">
                    <strong>{t.f2_s3_title}</strong>
                    <p>{t.f2_s3_desc}</p>
                  </div>
                </div>
              </div>

              <div className="feature-action-row">
                <button
                  type="button"
                  className="feature-cta-btn"
                  onClick={() => onNavigateToFeature("cameras", lang === "vi" ? "Camera giám sát" : "CCTV Cameras")}
                >
                  <span>{t.f2_cta}</span>
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 18 15 12 9 6"/></svg>
                </button>
              </div>
            </div>

            <div className="feature-visual-col">
              <div className="visual-card-frame">
                <div className="visual-card-header">
                  <span className="visual-tag cctv">CCTV &amp; IP NETWORK</span>
                  <span className="visual-stat">H.264 / MJPEG Stream</span>
                </div>
                <div className="visual-preview-box cctv-bg">
                  <div className="camera-matrix-grid">
                    <div className="matrix-cell">
                      <span className="cam-label">CAM-01 · {lang === "vi" ? "Phòng khách" : "Living Room"}</span>
                      <span className="cam-status ok">{lang === "vi" ? "Bình thường" : "Normal"}</span>
                    </div>
                    <div className="matrix-cell">
                      <span className="cam-label">CAM-02 · {lang === "vi" ? "Nhà bếp (Smartphone)" : "Kitchen (Phone)"}</span>
                      <span className="cam-status ok">{lang === "vi" ? "Bình thường" : "Normal"}</span>
                    </div>
                    <div className="matrix-cell">
                      <span className="cam-label">CAM-03 · {lang === "vi" ? "Kho hàng" : "Warehouse"}</span>
                      <span className="cam-status ok">{lang === "vi" ? "Bình thường" : "Normal"}</span>
                    </div>
                    <div className="matrix-cell add-cell">
                      <span className="plus-icon">+</span>
                      <span>{lang === "vi" ? "Thêm camera mới" : "Add Camera"}</span>
                    </div>
                  </div>
                </div>
                <div className="visual-card-footer">
                  <div className="mini-meta">
                    <span className="meta-label">{lang === "vi" ? "Giao thức:" : "Protocol:"}</span>
                    <span className="meta-val">RTSP / HTTP / MJPEG</span>
                  </div>
                  <div className="mini-meta">
                    <span className="meta-label">{lang === "vi" ? "Bảo mật:" : "Security:"}</span>
                    <span className="meta-val">LAN &amp; Tunneling</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================
          4. FEATURE 03: ASYNC VIDEO ANALYSIS
          ======================================================== */}
      <section className="landing-feature-section" id="sec-video">
        <div className="feature-container">
          <div className="feature-grid">
            <div className="feature-content-col">
              <div className="feature-eyebrow">
                <span className="feature-number-badge">{t.f3_badge_num}</span>
                <span className="feature-category">{t.f3_badge_cat}</span>
              </div>
              <h2 className="feature-title">
                {t.f3_title} <span className="gradient-fire">{t.f3_title_hl}</span>
              </h2>
              <p className="feature-desc">{t.f3_desc}</p>

              <div className="feature-checklist">
                <div className="check-item">
                  <div className="check-icon">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                  </div>
                  <div>
                    <strong>{t.f3_p1_title}</strong>
                    <p>{t.f3_p1_desc}</p>
                  </div>
                </div>

                <div className="check-item">
                  <div className="check-icon">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                  </div>
                  <div>
                    <strong>{t.f3_p2_title}</strong>
                    <p>{t.f3_p2_desc}</p>
                  </div>
                </div>

                <div className="check-item">
                  <div className="check-icon">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                  </div>
                  <div>
                    <strong>{t.f3_p3_title}</strong>
                    <p>{t.f3_p3_desc}</p>
                  </div>
                </div>
              </div>

              <div className="feature-action-row">
                <button
                  type="button"
                  className="feature-cta-btn"
                  onClick={() => onNavigateToFeature("videos", lang === "vi" ? "Video của tôi" : "My Videos")}
                >
                  <span>{t.f3_cta}</span>
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 18 15 12 9 6"/></svg>
                </button>
              </div>
            </div>

            <div className="feature-visual-col">
              <div className="visual-card-frame">
                <div className="visual-card-header">
                  <span className="visual-tag video">VIDEO WORKER</span>
                  <span className="visual-stat">Async Processing</span>
                </div>
                <div className="visual-preview-box video-bg">
                  <div className="video-scrubber-demo">
                    <div className="scrubber-bar">
                      <div className="scrubber-progress" style={{ width: "65%" }}></div>
                      <div className="event-marker marker-smoke" style={{ left: "28%" }} title="Phát hiện khói"></div>
                      <div className="event-marker marker-fire" style={{ left: "62%" }} title="Phát hiện lửa"></div>
                    </div>
                    <div className="scrubber-labels">
                      <span>00:15 {lang === "vi" ? "Khói bốc lên" : "Smoke onset"}</span>
                      <span>00:39 {lang === "vi" ? "Lửa bùng phát" : "Fire ignited"}</span>
                    </div>
                  </div>
                </div>
                <div className="visual-card-footer">
                  <div className="mini-meta">
                    <span className="meta-label">{lang === "vi" ? "Định dạng:" : "Format:"}</span>
                    <span className="meta-val">MP4 (Max 50MB / 4K)</span>
                  </div>
                  <div className="mini-meta">
                    <span className="meta-label">{lang === "vi" ? "Đầu ra:" : "Output:"}</span>
                    <span className="meta-val">Annotated MP4 + Snapshots</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================
          5. FEATURE 04: ZALO BOT ALERT
          ======================================================== */}
      <section className="landing-feature-section alt-bg" id="sec-zalo">
        <div className="feature-container">
          <div className="feature-grid reverse">
            <div className="feature-content-col">
              <div className="feature-eyebrow">
                <span className="feature-number-badge">{t.f4_badge_num}</span>
                <span className="feature-category">{t.f4_badge_cat}</span>
              </div>
              <h2 className="feature-title">
                {t.f4_title} <span className="gradient-smoke">{t.f4_title_hl}</span>
              </h2>
              <p className="feature-desc">{t.f4_desc}</p>

              <div className="feature-checklist">
                <div className="check-item">
                  <div className="check-icon">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                  </div>
                  <div>
                    <strong>{t.f4_p1_title}</strong>
                    <p>{t.f4_p1_desc}</p>
                  </div>
                </div>

                <div className="check-item">
                  <div className="check-icon">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                  </div>
                  <div>
                    <strong>{t.f4_p2_title}</strong>
                    <p>{t.f4_p2_desc}</p>
                  </div>
                </div>

                <div className="check-item">
                  <div className="check-icon">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                  </div>
                  <div>
                    <strong>{t.f4_p3_title}</strong>
                    <p>{t.f4_p3_desc}</p>
                  </div>
                </div>
              </div>

              <div className="feature-action-row">
                <button
                  type="button"
                  className="feature-cta-btn"
                  onClick={() => onNavigateToFeature("profile", lang === "vi" ? "Hồ sơ và Zalo" : "Profile & Zalo")}
                >
                  <span>{t.f4_cta}</span>
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 18 15 12 9 6"/></svg>
                </button>
              </div>
            </div>

            <div className="feature-visual-col">
              <div className="visual-card-frame">
                <div className="visual-card-header">
                  <span className="visual-tag zalo">ZALO NOTIFICATION</span>
                  <span className="visual-stat">Encrypted Fernet</span>
                </div>
                <div className="visual-preview-box zalo-bg">
                  <div className="zalo-chat-bubble-mockup">
                    <div className="zalo-bubble-header">
                      <div className="zalo-avatar">
                        <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                          <rect x="4" y="6" width="16" height="12" rx="3" />
                          <circle cx="9" cy="12" r="1.5" fill="#0068ff" />
                          <circle cx="15" cy="12" r="1.5" fill="#0068ff" />
                        </svg>
                      </div>
                      <div>
                        {/* Cập nhật tên Bot chuẩn theo đúng tài khoản Zalo Bot AI thực tế (ảnh 5) */}
                        <strong>Bot AI Cảnh Báo Cháy Realtime</strong>
                        <small>{lang === "vi" ? "Vừa xong" : "Just now"}</small>
                      </div>
                    </div>
                    <div className="zalo-bubble-body">
                      <p className="zalo-alert-headline">🚨 CẢNH BÁO HỎA HOẠN KHẨN CẤP</p>
                      <p className="zalo-alert-meta">
                        • <strong>{lang === "vi" ? "Địa điểm:" : "Location:"}</strong> Camera 02 ({lang === "vi" ? "Nhà bếp" : "Kitchen"})<br/>
                        • <strong>{lang === "vi" ? "Phát hiện:" : "Detected:"}</strong> Lửa (Độ tin cậy: 94.2%)<br/>
                        • <strong>{lang === "vi" ? "Thời gian:" : "Timestamp:"}</strong> 19:20:15
                      </p>
                      <div className="zalo-img-thumb">
                        <span className="thumb-box-tag">{lang === "vi" ? "Ảnh bằng chứng hiện trường" : "Evidence Snapshot"}</span>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="visual-card-footer">
                  <div className="mini-meta">
                    <span className="meta-label">{lang === "vi" ? "Kênh gửi:" : "Channel:"}</span>
                    <span className="meta-val">Zalo Bot Official Account</span>
                  </div>
                  <div className="mini-meta">
                    <span className="meta-label">{lang === "vi" ? "Bảo mật Token:" : "Security:"}</span>
                    <span className="meta-val">Fernet Encryption</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================
          6. FEATURE 05: AI CO-PILOT & PCCC ASSISTANT
          ======================================================== */}
      <section className="landing-feature-section" id="sec-copilot">
        <div className="feature-container">
          <div className="feature-grid">
            <div className="feature-content-col">
              <div className="feature-eyebrow">
                <span className="feature-number-badge">{t.f5_badge_num}</span>
                <span className="feature-category">{t.f5_badge_cat}</span>
              </div>
              <h2 className="feature-title">
                {t.f5_title} <span className="gradient-fire">{t.f5_title_hl}</span>
              </h2>
              <p className="feature-desc">{t.f5_desc}</p>

              <div className="feature-checklist">
                <div className="check-item">
                  <div className="check-icon">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                  </div>
                  <div>
                    <strong>{t.f5_p1_title}</strong>
                    <p>{t.f5_p1_desc}</p>
                  </div>
                </div>

                <div className="check-item">
                  <div className="check-icon">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                  </div>
                  <div>
                    <strong>{t.f5_p2_title}</strong>
                    <p>{t.f5_p2_desc}</p>
                  </div>
                </div>

                <div className="check-item">
                  <div className="check-icon">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                  </div>
                  <div>
                    <strong>{t.f5_p3_title}</strong>
                    <p>{t.f5_p3_desc}</p>
                  </div>
                </div>
              </div>

              <div className="feature-action-row">
                <button
                  type="button"
                  className="feature-cta-btn highlight"
                  onClick={handleChatbotClick}
                >
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                  <span>{t.f5_cta}</span>
                </button>
              </div>
            </div>

            <div className="feature-visual-col">
              <div className="visual-card-frame mascot-card-frame">
                <div className="visual-card-header">
                  <span className="visual-tag ai">FLARE AI CO-PILOT</span>
                  <span className="visual-stat">Voice &amp; Action Active</span>
                </div>
                <div className="visual-preview-box mascot-bg">
                  <div className="mascot-display-center">
                    <video
                      src="/mascot_flare.webm"
                      autoPlay
                      loop
                      muted
                      playsInline
                      className="landing-mascot-hero-video"
                      aria-label="FLARE Mascot Bé Lửa"
                    />
                    <div className="mascot-speech-bubble">
                      {lang === "vi"
                        ? '"Chào bạn! Mình là Bé Lửa, sẵn sàng hỗ trợ bạn theo dõi an toàn và trả lời mọi thắc mắc PCCC!"'
                        : '"Hello! I am Bé Lửa, here to assist with real-time safety monitoring and fire emergency guidance!"'}
                    </div>
                  </div>
                </div>
                <div className="visual-card-footer">
                  <div className="mini-meta">
                    <span className="meta-label">{lang === "vi" ? "Khả năng:" : "Features:"}</span>
                    <span className="meta-val">Voice-to-Action &amp; RAG Q&amp;A</span>
                  </div>
                  <div className="mini-meta">
                    <span className="meta-label">{lang === "vi" ? "Tiêu chuẩn:" : "Standards:"}</span>
                    <span className="meta-val">TCVN 3890:2023 · QCVN 06:2022</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
