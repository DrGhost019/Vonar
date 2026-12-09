"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {User,
  LogOut,
  ChevronDown,
  Sun,
  Moon,
  Menu,
  X,
  ShieldCheck,
} from "lucide-react";

const NAV_LINKS = [
  { href: "/", label: "صفحه اصلی" },
  { href: "/hafez", label: "فال حافظ" },
  { href: "/photo-contest", label: "عکس یلدایی" },
  { href: "/yaldaton", label: "یلداتون" },
  { href: "/game", label: "اسم و فامیل" },
  { href: "/poetry", label: "اشعار یلدا" },
  { href: "/facts", label: "دانستنی‌ها" },
  { href: "/cards", label: "کارت تبریک" },
  { href: "/about", label: "درباره وُنار" },
];

export function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active) setIsSuperAdmin(Boolean(d?.admin?.role === "SUPER_ADMIN"));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [pathname]);

  const [isDark, setIsDark] = useState(false);

  // وضعیت کاربر واردشده (نام و نام خانوادگی)
  const [fullName, setFullName] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  // همگام‌سازی تم لایت / دارک با html.dark
  useEffect(() => {
    const saved = localStorage.getItem("vonar_theme");
    const dark =
      saved === "dark" ||
      document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", dark);
    setIsDark(dark);
  }, []);

  // دریافت اطلاعات کاربر واردشده در بارگذاری و تغییر صفحه
  useEffect(() => {
    let active = true;
    async function fetchMe() {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json().catch(() => ({}));
        if (!active) return;
        const name =
          data?.user?.displayName || data?.admin?.fullName || null;
        setFullName(name);
      } catch {
        if (active) setFullName(null);
      }
    }
    fetchMe();
    setMenuOpen(false);
    setMobileOpen(false);
    return () => {
      active = false;
    };
  }, [pathname]);

  // بستن منوی کشویی با کلیک بیرون یا دکمه Escape
  useEffect(() => {
    if (!menuOpen) return;
    function handleOutside(e: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setMenuOpen(false);
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === "Escape") setMenuOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [menuOpen]);

  function toggleTheme(e: React.MouseEvent<HTMLButtonElement>) {
    const nextDark = !isDark;
    const apply = () => {
      document.documentElement.classList.toggle("dark", nextDark);
      localStorage.setItem("vonar_theme", nextDark ? "dark" : "light");
      setIsDark(nextDark);
    };

    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { ready: Promise<void> };
    };

    if (!doc.startViewTransition) {
      apply();
      return;
    }

    const x = e.clientX;
    const y = e.clientY;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const transition = doc.startViewTransition(apply);
    transition.ready.then(() => {
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${endRadius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 480,
          easing: "ease-in-out",
          pseudoElement: "::view-transition-new(root)",
        }
      );
    });
  }

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setFullName(null);
      setMenuOpen(false);
      window.location.href = "/";
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <header className="vonar-nav sticky top-0 z-40 w-full border-b backdrop-blur-md">
      <style>{`
        .vonar-nav {
          background-color: rgba(255, 251, 245, 0.9);
          border-color: rgba(213, 173, 104, 0.32);
          color: #23191B;
        }
        html.dark .vonar-nav {
          background-color: rgba(22, 12, 16, 0.9);
          border-color: rgba(213, 173, 104, 0.2);
          color: #F5E8DC;
        }
        .vonar-nav-link {
          color: #4A3539;
        }
        .vonar-nav-link:hover {
          color: #641E2B;
          background-color: rgba(100, 30, 43, 0.07);
        }
        html.dark .vonar-nav-link {
          color: #DECBC0;
        }
        html.dark .vonar-nav-link:hover {
          color: #F2CC8B;
          background-color: rgba(213, 173, 104, 0.12);
        }
        .vonar-nav-btn {
          background-color: #FFFDF9;
          border-color: rgba(213, 173, 104, 0.5);
          color: #641E2B;
        }
        .vonar-nav-btn:hover {
          background-color: #F6EBDC;
        }
        html.dark .vonar-nav-btn {
          background-color: #24141A;
          border-color: rgba(213, 173, 104, 0.34);
          color: #F2CC8B;
        }
        html.dark .vonar-nav-btn:hover {
          background-color: #311B23;
        }
        .vonar-nav-dropdown {
          background-color: #FFFDF9;
          border-color: rgba(213, 173, 104, 0.45);
          box-shadow: 0 18px 40px -12px rgba(74, 20, 30, 0.25);
        }
        html.dark .vonar-nav-dropdown {
          background-color: #221319;
          border-color: rgba(213, 173, 104, 0.32);
          box-shadow: 0 20px 45px -12px rgba(0, 0, 0, 0.72);
        }
        .vonar-logout-item {
          color: #B91C1C;
        }
        .vonar-logout-item:hover {
          background-color: rgba(185, 28, 28, 0.08);
        }
        html.dark .vonar-logout-item {
          color: #FCA5A5;
        }
        html.dark .vonar-logout-item:hover {
          background-color: rgba(248, 113, 113, 0.14);
        }
      `}</style>

      <div className="w-full px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
        {/* سمت راست: لوگوی شفاف و نام وُنار */}
        <Link href="/" className="flex items-center gap-2.5 shrink-0">
          <img
            src="/vonar-logo.png"
            alt="وُنار"
            className="h-11 w-auto object-contain"
          />
          <span
            className="text-xl font-extrabold tracking-tight"
            style={{ color: isDark ? "#F8E7D2" : "#641E2B" }}
          >
            وُنار
          </span>
        </Link>

        {/* وسط: لینک‌های ناوبری */}
        <nav className="hidden xl:flex items-center justify-center gap-1 flex-1">
          {NAV_LINKS.map((link) => {
            const active =
              link.href === "/"
                ? pathname === "/"
                : pathname?.startsWith(link.href);

            return (
              <Link
                key={link.href}
                href={link.href}
                className={`px-3.5 py-2 rounded-full text-sm font-semibold transition-all ${
                  active ? "" : "vonar-nav-link"
                }`}
                style={
                  active
                    ? {
                        backgroundColor: isDark ? "#7C2233" : "#641E2B",
                        color: "#FFF8EC",
                      }
                    : undefined
                }
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* سمت چپ: تغییر تم + دکمه ورود/ثبت‌نام یا نام کاربر با منوی کشویی خروج */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? "تغییر به حالت روشن" : "تغییر به حالت تاریک"}
            className="vonar-nav-btn w-10 h-10 rounded-xl border flex items-center justify-center transition-colors cursor-pointer"
          >
            {isDark ? (
              <Sun className="w-4 h-4" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>

          {/* بخش حساب کاربری */}
          {!fullName ? (
            <Link
              href="/auth"
              className="vonar-nav-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-bold transition-colors"
            >
              <User className="w-4 h-4" />
              <span>ورود / ثبت‌نام</span>
            </Link>
          ) : (
            <div ref={dropdownRef} className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                className="vonar-nav-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-bold transition-colors cursor-pointer max-w-[220px]"
              >
                <User className="w-4 h-4 shrink-0" />
                <span className="truncate">{fullName}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ${
                    menuOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="vonar-nav-dropdown absolute left-0 mt-2 w-44 rounded-2xl border p-1.5 z-50"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    disabled={loggingOut}
                    className="vonar-logout-item w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-bold transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>{loggingOut ? "در حال خروج..." : "خروج"}</span>
                  </button>
              {isSuperAdmin && (
                <Link
                  href="/admin"
                  className="mt-1 flex w-full items-center justify-center gap-2 rounded-xl border-t border-white/10 px-3 py-2 text-xs font-bold text-[#F2CC8B] hover:bg-white/5 transition-colors"
                >
                  <ShieldCheck className="h-4 w-4 shrink-0" />
                  <span>ورود به پنل</span>
                </Link>
              )}
                </div>
              )}
            </div>
          )}

          {/* دکمه منوی موبایل */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="منو"
            className="xl:hidden vonar-nav-btn w-10 h-10 rounded-xl border flex items-center justify-center cursor-pointer"
          >
            {mobileOpen ? (
              <X className="w-5 h-5" />
            ) : (
              <Menu className="w-5 h-5" />
            )}
          </button>
        </div>
      </div>

      {/* منوی موبایل */}
      {mobileOpen && (
        <div
          className="xl:hidden border-t px-4 py-3 space-y-1"
          style={{
            borderColor: isDark
              ? "rgba(213, 173, 104, 0.2)"
              : "rgba(213, 173, 104, 0.32)",
          }}
        >
          {NAV_LINKS.map((link) => {
            const active =
              link.href === "/"
                ? pathname === "/"
                : pathname?.startsWith(link.href);

            return (
              <Link
                key={link.href}
                href={link.href}
                className={`block px-4 py-2.5 rounded-xl text-sm font-semibold ${
                  active ? "" : "vonar-nav-link"
                }`}
                style={
                  active
                    ? {
                        backgroundColor: isDark ? "#7C2233" : "#641E2B",
                        color: "#FFF8EC",
                      }
                    : undefined
                }
              >
                {link.label}
              </Link>
            );
          })}
        </div>
      )}
    </header>
  );
}