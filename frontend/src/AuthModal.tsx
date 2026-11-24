/**
 * ==============================================================================
 * HỆ THỐNG PHÁT HIỆN KHÓI & LỬA THỜI GIAN THỰC (FLARE - REAL-TIME SMOKE & FIRE)
 * File: frontend/src/AuthModal.tsx
 * Mô tả: Hộp thoại xác thực người dùng (Modal Login & Register):
 *        - Cho phép chuyển đổi nhanh giữa Đăng nhập và Đăng ký tài khoản.
 *        - Bắt lỗi xác thực, xử lý cookie HttpOnly bảo mật và tự động đồng bộ vai trò người dùng.
 * ==============================================================================
 */

import { useEffect, useState } from "react";
import { api, json } from "./api";
import type { User } from "./types";
import type { Language } from "./i18n";
import { translations } from "./i18n";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (user: User) => void;
  initialMode?: "login" | "register";
  targetFeatureName?: string;
  lang?: Language;
}

export function AuthModal({
  isOpen,
  onClose,
  onLoginSuccess,
  initialMode = "login",
  targetFeatureName,
  lang = "vi",
}: AuthModalProps) {
  const [mode, setMode] = useState<"login" | "register">(initialMode);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const t = translations[lang] || translations.vi;

  useEffect(() => {
    setMode(initialMode);
    setErrorMessage("");
    setSuccessMessage("");
  }, [initialMode, isOpen]);

  // Đóng modal khi bấm phím Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      if (mode === "register" && password !== passwordConfirm) {
        throw new Error(t.modal_err_mismatch);
      }

      const payload =
        mode === "register"
          ? { username, password, password_confirm: passwordConfirm }
          : { username, password };

      const user = await api<User>(`/api/auth/${mode}`, json("POST", payload));
      setSuccessMessage(mode === "login" ? t.modal_success_login : t.modal_success_register);
      setTimeout(() => {
        onLoginSuccess(user);
        onClose();
      }, 300);
    } catch (reason) {
      setErrorMessage(reason instanceof Error ? reason.message : "Authentication error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-modal-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="auth-modal-card" onClick={(e) => e.stopPropagation()}>
        {/* Nút đóng modal */}
        <button
          type="button"
          className="auth-modal-close"
          onClick={onClose}
          aria-label="Close"
        >
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18"/>
            <line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </button>

        {/* Header Modal */}
        <div className="auth-modal-header">
          <div className="auth-modal-brand">
            <div className="auth-mascot-pill">
              <video
                src="/mascot_flare.webm"
                autoPlay
                loop
                muted
                playsInline
                className="auth-mascot-img"
                aria-label="FLARE Mascot"
              />
            </div>
            <div>
              <h3 className="auth-modal-title">
                {mode === "login" ? t.modal_title_login : t.modal_title_register}
              </h3>
              <p className="auth-modal-subtitle">
                {targetFeatureName ? (
                  <span className="feature-intent-badge">
                    {t.modal_intent_prefix} <strong>{targetFeatureName}</strong>
                  </span>
                ) : (
                  t.brand_tagline
                )}
              </p>
            </div>
          </div>
        </div>

        {/* Tab chuyển đổi Đăng nhập / Đăng ký */}
        <div className="auth-modal-tabs">
          <button
            type="button"
            className={`auth-tab-btn ${mode === "login" ? "active" : ""}`}
            onClick={() => {
              setMode("login");
              setErrorMessage("");
              setSuccessMessage("");
            }}
          >
            {t.modal_tab_login}
          </button>
          <button
            type="button"
            className={`auth-tab-btn ${mode === "register" ? "active" : ""}`}
            onClick={() => {
              setMode("register");
              setErrorMessage("");
              setSuccessMessage("");
            }}
          >
            {t.modal_tab_register}
          </button>
        </div>

        {/* Thông báo lỗi / thành công */}
        {errorMessage && (
          <div className="auth-modal-alert error" role="alert">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10"/>
              <line x1="12" y1="8" x2="12" y2="12"/>
              <line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
            <span>{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div className="auth-modal-alert success" role="status">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
              <polyline points="22 4 12 14.01 9 11.01"/>
            </svg>
            <span>{successMessage}</span>
          </div>
        )}

        {/* Form nhập liệu - Đã xử lý triệt để lỗi đè icon bằng padding-left: 42px và icon căn giữa */}
        <form className="auth-modal-form" onSubmit={submit}>
          <div className="form-field">
            <label htmlFor="auth-username">{t.modal_label_username}</label>
            <div className="input-wrap auth-input-wrap">
              <svg className="auth-input-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/>
                <circle cx="12" cy="7" r="4"/>
              </svg>
              <input
                id="auth-username"
                className="auth-text-input"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                minLength={3}
                placeholder={t.modal_placeholder_username}
                autoFocus
              />
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="auth-password">{t.modal_label_password}</label>
            <div className="input-wrap auth-input-wrap">
              <svg className="auth-input-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
              </svg>
              <input
                id="auth-password"
                className="auth-text-input"
                type="password"
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={mode === "register" ? 10 : undefined}
                placeholder="••••••••••••"
              />
            </div>
            {mode === "register" && (
              <small className="field-hint">{t.modal_hint_password}</small>
            )}
          </div>

          {mode === "register" && (
            <div className="form-field">
              <label htmlFor="auth-password-confirm">{t.modal_label_confirm}</label>
              <div className="input-wrap auth-input-wrap">
                <svg className="auth-input-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                </svg>
                <input
                  id="auth-password-confirm"
                  className="auth-text-input"
                  type="password"
                  autoComplete="new-password"
                  value={passwordConfirm}
                  onChange={(e) => setPasswordConfirm(e.target.value)}
                  required
                  minLength={10}
                  placeholder="••••••••••••"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            className="auth-modal-submit-btn"
            disabled={busy}
          >
            {busy ? (
              <span className="btn-loading">
                <span className="spinner"></span>
                <span>{t.modal_btn_busy}</span>
              </span>
            ) : mode === "login" ? (
              t.modal_btn_login
            ) : (
              t.modal_btn_register
            )}
          </button>
        </form>

        <div className="auth-modal-footer">
          <p className="auth-switch-text">
            {mode === "login" ? t.modal_switch_to_reg_prompt : t.modal_switch_to_login_prompt}
            <button
              type="button"
              className="auth-switch-link"
              onClick={() => {
                setMode(mode === "login" ? "register" : "login");
                setPasswordConfirm("");
                setErrorMessage("");
                setSuccessMessage("");
              }}
            >
              {mode === "login" ? t.modal_switch_to_reg_btn : t.modal_switch_to_login_btn}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
