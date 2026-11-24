/**
 * ==============================================================================
 * HỆ THỐNG PHÁT HIỆN KHÓI & LỬA THỜI GIAN THỰC (FLARE - REAL-TIME SMOKE & FIRE)
 * File: frontend/src/Footer.tsx
 * Mô tả: Thành phần chân trang (Footer) hiển thị thông tin bản quyền KLTN,
 *        công nghệ cốt lõi, liên kết điều hướng nhanh và hỗ trợ khẩn cấp 114.
 * ==============================================================================
 */

import type { Language } from "./i18n";
import { translations } from "./i18n";

interface FooterProps {
  lang?: Language;
}

export function Footer({ lang = "vi" }: FooterProps) {
  const t = translations[lang] || translations.vi;

  return (
    <footer className="flare-footer">
      <div className="footer-container">
        {/* Cột 1: Thông tin thương hiệu & Giới thiệu */}
        <div className="footer-col brand-col">
          <div className="footer-brand">
            <div className="footer-logo-badge" aria-hidden="true">
              <span className="footer-flame-dot"></span>
              <strong>FLARE</strong>
            </div>
            <span className="footer-brand-sub">{t.brand_tagline}</span>
          </div>
          <p className="footer-desc">{t.footer_desc}</p>
          <div className="footer-tech-chips">
            <span className="tech-chip">YOLO11n</span>
            <span className="tech-chip">WebSocket Realtime</span>
            <span className="tech-chip">Zalo Bot Alert</span>
            <span className="tech-chip">RAG AI Co-pilot</span>
          </div>
        </div>

        {/* Cột 2: Hệ sinh thái Tính năng */}
        <div className="footer-col">
          <h4 className="footer-col-title">{t.footer_eco_title}</h4>
          <ul className="footer-links">
            <li>
              <a href="#sec-webcam">{t.f1_title} {t.f1_title_hl}</a>
            </li>
            <li>
              <a href="#sec-camera">{t.f2_title} {t.f2_title_hl}</a>
            </li>
            <li>
              <a href="#sec-video">{t.f3_title} {t.f3_title_hl}</a>
            </li>
            <li>
              <a href="#sec-zalo">{t.f4_title} {t.f4_title_hl}</a>
            </li>
            <li>
              <a href="#sec-copilot">{t.f5_title} {t.f5_title_hl}</a>
            </li>
          </ul>
        </div>

        {/* Cột 3: An toàn PCCC & Đường dây Khẩn cấp */}
        <div className="footer-col">
          <h4 className="footer-col-title">{t.footer_emergency_title}</h4>
          <div className="emergency-hotline-box">
            <div className="hotline-card fire-hotline">
              <span className="hotline-number">114</span>
              <div className="hotline-text">
                <strong>{t.footer_fire_service}</strong>
                <small>{t.footer_fire_sub}</small>
              </div>
            </div>
            <div className="hotline-card medical-hotline">
              <span className="hotline-number">115</span>
              <div className="hotline-text">
                <strong>{t.footer_medical_service}</strong>
                <small>{t.footer_medical_sub}</small>
              </div>
            </div>
          </div>
          <p className="standards-note">
            {t.footer_standards_note} <strong>TCVN 3890:2023</strong> &amp; <strong>QCVN 06:2022/BXD</strong>.
          </p>
        </div>

        {/* Cột 4: Thông tin Dự án & Liên hệ */}
        <div className="footer-col">
          <h4 className="footer-col-title">{t.footer_project_info_title}</h4>
          <ul className="footer-info-list">
            <li>
              <span className="info-label">{t.footer_ai_arch}</span>
              <span className="info-value">YOLO11n</span>
            </li>
            <li>
              <span className="info-label">{t.footer_purpose}</span>
              <span className="info-value">{t.footer_purpose_val}</span>
            </li>
          </ul>

          <h4 className="footer-col-title sub-contact">{t.footer_contact_title}</h4>
          <ul className="footer-info-list contact-list">
            <li>
              <span className="info-label">{t.footer_phone}</span>
              <span className="info-value">0335752607</span>
            </li>
            <li>
              <span className="info-label">{t.footer_email}</span>
              <span className="info-value">quyen912.it@gmail.com</span>
            </li>
            <li className="social-row">
              <span className="info-label">{t.footer_social}</span>
              <div className="social-links-wrap">
                <a
                  href="https://www.facebook.com/share/1HaxFNALiQ/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="social-btn facebook"
                  aria-label="Facebook Profile"
                  title="Facebook"
                >
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                  </svg>
                </a>
                <a
                  href="https://www.instagram.com/_thah.wyen_/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="social-btn instagram"
                  aria-label="Instagram Profile"
                  title="Instagram"
                >
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
                    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                  </svg>
                </a>
              </div>
            </li>
          </ul>
        </div>
      </div>

      {/* Dòng Bản quyền cuối trang */}
      <div className="footer-bottom-bar">
        <div className="footer-bottom-container">
          <p className="copyright-text">{t.footer_rights}</p>
          <div className="footer-bottom-badges">
            <span className="badge-live-dot"></span>
            <span className="badge-live-text">{t.footer_active_badge}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
