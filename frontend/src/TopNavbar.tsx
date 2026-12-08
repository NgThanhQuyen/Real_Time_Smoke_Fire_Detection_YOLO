/**
 * ==============================================================================
 * HỆ THỐNG PHÁT HIỆN KHÓI & LỬA THỜI GIAN THỰC (FLARE - REAL-TIME SMOKE & FIRE)
 * File: frontend/src/TopNavbar.tsx
 * Mô tả: Thanh điều hướng cấp cao (Top Navigation Bar) của hệ thống:
 *        - Chuyển đổi linh hoạt giữa các phân hệ (Giới thiệu, Giám sát, Camera, Video, Quản trị).
 *        - Nút chuyển giao diện Sáng / Tối (Theme Light/Dark).
 *        - Nút chuyển ngôn ngữ Tiếng Việt / English (i18n).
 *        - Đăng nhập, Đăng ký và Menu người dùng.
 * ==============================================================================
 */

import { useEffect, useRef, useState } from "react";
import type { Area, User } from "./types";
import type { Language } from "./i18n";
import { translations } from "./i18n";

interface TopNavbarProps {
  user: User | null;
  currentArea: Area;
  onSelectArea: (area: Area) => void;
  theme: "light" | "dark";
  onToggleTheme: () => void;
  lang?: Language;
  onToggleLang?: () => void;
  onOpenAuthModal: (intentArea?: Area, featureName?: string) => void;
  onLogout: () => void;
}

export function TopNavbar({
  user,
  currentArea,
  onSelectArea,
  theme,
  onToggleTheme,
  lang = "vi",
  onToggleLang,
  onOpenAuthModal,
  onLogout,
}: TopNavbarProps) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement | null>(null);

  const t = translations[lang] || translations.vi;

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 20) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleOutside = (event: MouseEvent | TouchEvent) => {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) {
        setMobileMenuOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("touchstart", handleOutside, { passive: true });
    window.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("touchstart", handleOutside);
      window.removeEventListener("keydown", handleKey);
    };
  }, [mobileMenuOpen]);

  const isOpsAdmin = user?.roles.includes("admin_ops");
  const isModelAdmin = user?.roles.includes("admin_model");
  const isStaff = isOpsAdmin || isModelAdmin;

  const getNavItems = (): { area: Area; label: string; icon: React.ReactNode }[] => {
    if (!user) {
      return [
        {
          area: "home",
          label: t.nav_home,
          icon: (
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
              <polyline points="9 22 9 12 15 12 15 22"/>
            </svg>
          ),
        },
        {
          area: "realtime",
          label: t.nav_webcam_guest,
          icon: (
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M23 12a11 11 0 1 1-22 0 11 11 0 0 1 22 0Z"/>
              <circle cx="12" cy="12" r="3"/>
              <path d="M12 2a10 10 0 0 1 10 10"/>
            </svg>
          ),
        },
        {
          area: "cameras",
          label: t.nav_cameras_guest,
          icon: (
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M23 7l-7 5 7 5V7z" />
              <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
              <circle cx="8.5" cy="12" r="2.5" />
            </svg>
          ),
        },
        {
          area: "videos",
          label: t.nav_videos_guest,
          icon: (
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="23 7 16 12 23 17 23 7"/>
              <rect x="1" y="5" width="15" height="14" rx="2" ry="2"/>
            </svg>
          ),
        },
        {
          area: "profile",
          label: t.nav_zalo_guest,
          icon: (
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
              <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
            </svg>
          ),
        },
      ];
    }

    if (isOpsAdmin) {
      return [
        {
          area: "home",
          label: t.nav_home,
          icon: (
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
              <polyline points="9 22 9 12 15 12 15 22"/>
            </svg>
          ),
        },
        {
          area: "events",
          label: t.nav_events,
          icon: (
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>
            </svg>
          ),
        },
        {
          area: "jobs",
          label: t.nav_jobs,
          icon: (
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
              <polyline points="14 2 14 8 20 8"/>
              <line x1="16" y1="13" x2="8" y2="13"/>
              <line x1="16" y1="17" x2="8" y2="17"/>
            </svg>
          ),
        },
        {
          area: "accounts",
          label: t.nav_accounts,
          icon: (
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
              <circle cx="9" cy="7" r="4"/>
              <path d="M22 21v-2a4 4 0 0 0-3-3.87"/>
              <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
            </svg>
          ),
        },
        {
          area: "versions",
          label: t.nav_versions,
          icon: (
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m7.5 4.27 9 5.15"/>
              <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/>
              <path d="m3.3 7 8.7 5 8.7-5"/>
              <path d="M12 22V12"/>
            </svg>
          ),
        },
      ];
    }

    if (isModelAdmin) {
      return [
        {
          area: "home",
          label: t.nav_home,
          icon: (
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
              <polyline points="9 22 9 12 15 12 15 22"/>
            </svg>
          ),
        },
        {
          area: "reviews",
          label: t.nav_reviews,
          icon: (
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect width="18" height="18" x="3" y="3" rx="2"/>
              <path d="m9 12 2 2 4-4"/>
            </svg>
          ),
        },
        {
          area: "candidates",
          label: t.nav_candidates,
          icon: (
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/>
              <path d="M12 12v9"/>
              <path d="m16 16-4-4-4 4"/>
            </svg>
          ),
        },
      ];
    }

    // Menu cho Người dùng thông thường
    return [
      {
        area: "home",
        label: t.nav_home,
        icon: (
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
            <polyline points="9 22 9 12 15 12 15 22"/>
          </svg>
        ),
      },
      {
        area: "realtime",
        label: t.nav_webcam,
        icon: (
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M23 12a11 11 0 1 1-22 0 11 11 0 0 1 22 0Z"/>
            <circle cx="12" cy="12" r="3"/>
            <path d="M12 2a10 10 0 0 1 10 10"/>
          </svg>
        ),
      },
      {
        area: "cameras",
        label: t.nav_cameras,
        icon: (
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M23 7l-7 5 7 5V7z" />
            <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
            <circle cx="8.5" cy="12" r="2.5" />
          </svg>
        ),
      },
      {
        area: "videos",
        label: t.nav_videos,
        icon: (
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="23 7 16 12 23 17 23 7"/>
            <rect x="1" y="5" width="15" height="14" rx="2" ry="2"/>
          </svg>
        ),
      },
      {
        area: "profile",
        label: t.nav_profile,
        icon: (
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/>
            <circle cx="12" cy="7" r="4"/>
          </svg>
        ),
      },
    ];
  };

  const navItems = getNavItems();

  const handleNavClick = (itemArea: Area) => {
    setMobileMenuOpen(false);
    if (!user) {
      if (itemArea === "home") {
        onSelectArea("home");
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      const elementMap: Record<string, string> = {
        realtime: "sec-webcam",
        cameras: "sec-camera",
        videos: "sec-video",
        profile: "sec-zalo",
      };
      const elemId = elementMap[itemArea];
      if (elemId && document.getElementById(elemId)) {
        document.getElementById(elemId)?.scrollIntoView({ behavior: "smooth" });
      } else {
        onOpenAuthModal(itemArea);
      }
      return;
    }

    onSelectArea(itemArea);
    if (itemArea === "home") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <header ref={headerRef} className={`top-navbar ${isScrolled ? "scrolled" : ""}`}>
      <div className="navbar-container">
        {/* Brand Logo & Name */}
        <div
          className="navbar-brand"
          onClick={() => {
            setMobileMenuOpen(false);
            onSelectArea("home");
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setMobileMenuOpen(false);
              onSelectArea("home");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }
          }}
          role="button"
          tabIndex={0}
          aria-label="FLARE Home"
        >
          <div className="navbar-mascot-wrap">
            <video
              src="/mascot_flare.webm"
              autoPlay
              loop
              muted
              playsInline
              className="navbar-mascot-video"
              aria-label="FLARE Mascot"
            />
          </div>
          <div className="navbar-brand-text">
            <div className="navbar-brand-title">
              <strong>FLARE</strong>
              {isOpsAdmin && <span className="role-chip ops">ADMIN OPS</span>}
              {isModelAdmin && <span className="role-chip model">ADMIN MODEL</span>}
            </div>
            <span className="navbar-brand-subtitle">{t.brand_tagline}</span>
          </div>
        </div>

        {/* Desktop Navigation Items */}
        <nav className="navbar-nav desktop-nav" aria-label={t.mobile_menu}>
          {navItems.map((item) => {
            const isActive = currentArea === item.area;
            return (
              <button
                key={item.area}
                type="button"
                className={`nav-item ${isActive ? "active" : ""}`}
                onClick={() => handleNavClick(item.area)}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right Side Actions */}
        <div className="navbar-actions">
          {/* Language Switcher Pill */}
          {onToggleLang && (
            <button
              type="button"
              className="lang-switcher-btn"
              onClick={onToggleLang}
              title={lang === "vi" ? "Switch to English" : "Chuyển sang Tiếng Việt"}
              aria-label="Chuyển đổi ngôn ngữ"
            >
              <span className={`lang-pill ${lang === "vi" ? "active" : ""}`}>VI</span>
              <span className="lang-sep">/</span>
              <span className={`lang-pill ${lang === "en" ? "active" : ""}`}>EN</span>
            </button>
          )}

          {/* Theme Toggle Button */}
          <button
            type="button"
            className="navbar-icon-btn"
            onClick={onToggleTheme}
            title={theme === "dark" ? t.theme_to_light : t.theme_to_dark}
            aria-label={theme === "dark" ? t.theme_to_light : t.theme_to_dark}
          >
            {theme === "dark" ? (
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="5"/>
                <line x1="12" y1="1" x2="12" y2="3"/>
                <line x1="12" y1="21" x2="12" y2="23"/>
                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/>
                <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
                <line x1="1" y1="12" x2="3" y2="12"/>
                <line x1="21" y1="12" x2="23" y2="12"/>
                <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/>
                <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
              </svg>
            )}
          </button>

          {!user ? (
            <button
              type="button"
              className="navbar-auth-btn"
              onClick={() => onOpenAuthModal()}
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/>
                <polyline points="10 17 15 12 10 7"/>
                <line x1="15" y1="12" x2="3" y2="12"/>
              </svg>
              <span>{t.sign_in}</span>
            </button>
          ) : (
            <div className="navbar-user-block">
              <div className="navbar-user-pill" title={`Tài khoản: ${user.username}`}>
                <div className="navbar-avatar" aria-hidden="true">
                  {(user.profile.full_name || user.username).charAt(0).toUpperCase()}
                </div>
                <div className="navbar-user-info">
                  <span className="navbar-user-name">{user.profile.full_name || user.username}</span>
                  <small className="navbar-user-role">
                    {isStaff ? (isOpsAdmin ? t.ops_role_label : t.model_role_label) : t.user_role_label}
                  </small>
                </div>
              </div>

              <button
                type="button"
                className="navbar-logout-btn"
                onClick={onLogout}
                title={t.sign_out}
                aria-label={t.sign_out}
              >
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                  <polyline points="16 17 21 12 16 7"/>
                  <line x1="21" y1="12" x2="9" y2="12"/>
                </svg>
              </button>
            </div>
          )}

          {/* Mobile Hamburger Button */}
          <button
            type="button"
            className="navbar-mobile-toggle"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label={t.mobile_menu}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? (
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18"/>
                <line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="3" y1="12" x2="21" y2="12"/>
                <line x1="3" y1="6" x2="21" y2="6"/>
                <line x1="3" y1="18" x2="21" y2="18"/>
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="mobile-nav-drawer">
          {user && (
            <div className="mobile-drawer-user">
              <div className="navbar-avatar" aria-hidden="true">
                {(user.profile.full_name || user.username).charAt(0).toUpperCase()}
              </div>
              <div className="mobile-drawer-user-info">
                <strong>{user.profile.full_name || user.username}</strong>
                <span>
                  {isStaff ? (isOpsAdmin ? t.ops_role_label : t.model_role_label) : t.user_role_label}
                </span>
              </div>
            </div>
          )}
          <nav aria-label={t.mobile_menu}>
            {navItems.map((item) => (
              <button
                key={item.area}
                type="button"
                className={`mobile-nav-item ${currentArea === item.area ? "active" : ""}`}
                onClick={() => handleNavClick(item.area)}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
            {!user ? (
              <button
                type="button"
                className="mobile-nav-item auth-action"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenAuthModal();
                }}
              >
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/>
                  <polyline points="10 17 15 12 10 7"/>
                  <line x1="15" y1="12" x2="3" y2="12"/>
                </svg>
                <span>{t.sign_in}</span>
              </button>
            ) : (
              <button
                type="button"
                className="mobile-nav-item logout-action"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onLogout();
                }}
              >
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                  <polyline points="16 17 21 12 16 7"/>
                  <line x1="21" y1="12" x2="9" y2="12"/>
                </svg>
                <span>{t.sign_out}</span>
              </button>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
