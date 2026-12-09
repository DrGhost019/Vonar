"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AdminYaldatonTab } from "@/components/AdminYaldatonTab";
import { AdminContentTab } from "@/components/AdminContentTab";
import {
  User,
  LayoutDashboard,
  Camera,
  Award,
  Trophy,
  Users, 
  BookOpen,
  Settings,
  ClipboardList,
  LogOut,
  Download,
  CheckCircle2,
  XCircle,
  Trash2,
  Dice5,
  RefreshCw,
  Maximize2,
  X,
  Search,
} from "lucide-react";

type Tab =
  | "dashboard"
  | "photos"
  | "riddles"
  | "lottery"
  | "users"
  | "content"
  | "settings"
  | "logs";

interface AdminUser {
  adminId: string;
  username: string;
  fullName: string;
  role: "SUPER_ADMIN" | "ADMIN";
}

function toPersianDigits(input: string | number): string {
  const map = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
  return String(input).replace(/\d/g, (d) => map[Number(d)]);
}

async function safeJson<T>(url: string, fallback: T): Promise<T> {
  try {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) return fallback;
    const data = await res.json().catch(() => null);
    return (data ?? fallback) as T;
  } catch {
    return fallback;
  }
}

export default function AdminPage() {
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [checking, setChecking] = useState(true);
  const [loadingData, setLoadingData] = useState(false);
  const [tab, setTab] = useState<Tab>("dashboard");

  // Login form
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);

  // Data states
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [overview, setOverview] = useState<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [photos, setPhotos] = useState<any[]>([]);
  const [photoFilter, setPhotoFilter] = useState("PENDING");
  const [photoSearch, setPhotoSearch] = useState("");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [contentData, setContentData] = useState<{ poems: any[]; facts: any[] }>({
    poems: [],
    facts: [],
  });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [settingsList, setSettingsList] = useState<any[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [userQuery, setUserQuery] = useState("");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [previewPhoto, setPreviewPhoto] = useState<any | null>(null);

  useEffect(() => {
    if (!previewPhoto) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPreviewPhoto(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [previewPhoto]);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  }

  async function refreshAll(overrideFilter?: string) {
    const activeFilter = overrideFilter !== undefined ? overrideFilter : photoFilter;
    setLoadingData(true);
    try {
      const [ov, ph, ct, st] = await Promise.all([
        safeJson("/api/admin/overview", null),
        safeJson(
          `/api/admin/photos?status=${encodeURIComponent(activeFilter)}&q=${encodeURIComponent(photoSearch)}`,
          { photos: [] }
        ),
        safeJson("/api/admin/content", { poems: [], facts: [] }),
        safeJson("/api/admin/settings", { settings: [] }),
      ]);
      if (ov) setOverview(ov);
      setPhotos(ph?.photos || []);
      setContentData({ poems: ct?.poems || [], facts: ct?.facts || [] });
      setSettingsList(st?.settings || []);
    } finally {
      setLoadingData(false);
    }
  }

  useEffect(() => {
    fetch("/api/admin/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json().catch(() => ({})) : {}))
      .then((d: { admin?: AdminUser | null }) => {
        setAdmin(d?.admin || null);
        if (d?.admin) refreshAll();
      })
      .catch(() => setAdmin(null))
      .finally(() => setChecking(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError(null);
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setLoginError(data.error || "ورود ناموفق بود");
      return;
    }
    setAdmin(data.admin);
    await refreshAll();
  }

  async function handleLogout() {
    await fetch("/api/admin/logout", { method: "POST" });
    setAdmin(null);
  }

  async function moderatePhoto(id: string, status: "APPROVED" | "REJECTED") {
    let rejectionReason: string | undefined;
    if (status === "REJECTED") {
      rejectionReason = prompt("دلیل رد شدن عکس را بنویسید:") || "عدم تطابق با قوانین مسابقه";
    }
    const res = await fetch("/api/admin/photos", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status, rejectionReason }),
    });
    if (res.ok) {
      if (photoFilter === "PENDING") {
        setPhotos((prev) => prev.filter((item) => item.id !== id));
      }
      setPreviewPhoto((prev: { id?: string } | null) => (prev?.id === id ? null : prev));
      showToast(status === "APPROVED" ? "عکس تأیید و در گالری منتشر شد." : "عکس رد شد.");
      await refreshAll();
    }
  }

  async function deletePhoto(id: string) {
    if (!confirm("آیا از حذف کامل این عکس مطمئن هستید؟")) return;
    const res = await fetch(`/api/admin/photos?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      setPreviewPhoto((prev: { id?: string } | null) => (prev?.id === id ? null : prev));
      showToast("عکس به طور کامل حذف شد.");
      await refreshAll();
    }
  }

  async function runLottery(action: "draw_photo_winner" | "finalize_riddle_winner") {
    if (!confirm("آیا از اجرای این عملیات و ثبت رسمی برنده مطمئن هستید؟")) return;
    const res = await fetch("/api/admin/lottery", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showToast(data.error || "خطا در اجرای عملیات");
      return;
    }
    showToast("برنده با موفقیت انتخاب و در گزارش فعالیت مدیران ثبت شد!");
    await refreshAll();
  }

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        updates: settingsList.map((s) => ({ key: s.key, value: s.value })),
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showToast(data.error || "خطا در ذخیره تنظیمات");
      return;
    }
    showToast("تنظیمات با موفقیت ذخیره شد.");
    await refreshAll();
  }

  const themeStyles = (
    <style>{`
      .admin-theme {
        --ad-bg: #F8F1E7;
        --ad-glow: rgba(213, 173, 104, 0.22);
        --ad-sidebar: #FFFBF3;
        --ad-surface: #FFFBF3;
        --ad-surface-alt: #FAF2E3;
        --ad-card: #FFFFFF;
        --ad-border: rgba(213, 173, 104, 0.36);
        --ad-border-strong: rgba(213, 173, 104, 0.58);
        --ad-title: #641E2B;
        --ad-ink: #3A1E24;
        --ad-subtitle: #5E4A43;
        --ad-meta: #8A6B52;
        --ad-pomegranate: #A83246;
        --ad-green-bg: rgba(49, 92, 72, 0.12);
        --ad-green-text: #27533F;
        --ad-input-bg: #FFFDF9;
        --ad-input-border: rgba(213, 173, 104, 0.45);
        --ad-shadow: 0 18px 45px -18px rgba(74, 20, 30, 0.14);
        background-color: var(--ad-bg);
        color: var(--ad-ink);
      }

      html.dark .admin-theme {
        --ad-bg: #130A0D;
        --ad-glow: rgba(213, 173, 104, 0.12);
        --ad-sidebar: #190E12;
        --ad-surface: #1C1116;
        --ad-surface-alt: #160D11;
        --ad-card: #24141A;
        --ad-border: rgba(213, 173, 104, 0.22);
        --ad-border-strong: rgba(213, 173, 104, 0.42);
        --ad-title: #F8E7D2;
        --ad-ink: #F5E8DC;
        --ad-subtitle: #CBB8AE;
        --ad-meta: #C5A47A;
        --ad-pomegranate: #E56B7F;
        --ad-green-bg: rgba(105, 196, 157, 0.14);
        --ad-green-text: #69C49D;
        --ad-input-bg: #170D11;
        --ad-input-border: rgba(213, 173, 104, 0.28);
        --ad-shadow: 0 22px 55px -18px rgba(0, 0, 0, 0.65);
      }

      .admin-theme .ad-input,
      .admin-theme .input-vonar {
        background-color: var(--ad-input-bg);
        border: 1px solid var(--ad-input-border);
        color: var(--ad-ink);
        border-radius: 0.75rem;
      }
      .admin-theme .ad-input::placeholder,
      .admin-theme .input-vonar::placeholder {
        color: var(--ad-meta);
        opacity: 0.72;
      }
      .admin-theme .ad-input:focus,
      .admin-theme .input-vonar:focus {
        outline: none;
        border-color: #D5AD68;
        box-shadow: 0 0 0 3px rgba(213, 173, 104, 0.2);
      }

      .admin-theme .card-vonar {
        background-color: var(--ad-surface) !important;
        border-color: var(--ad-border-strong) !important;
        color: var(--ad-ink) !important;
        box-shadow: var(--ad-shadow) !important;
        border-radius: 1.5rem !important;
      }
    `}</style>
  );

  if (checking) {
    return (
      <main className="admin-theme min-h-[calc(100vh-5rem)] flex items-center justify-center p-6">
        {themeStyles}
        <div
          className="rounded-2xl border px-6 py-4 text-sm font-semibold"
          style={{
            backgroundColor: "var(--ad-surface)",
            borderColor: "var(--ad-border-strong)",
            color: "var(--ad-title)",
          }}
        >
          در حال بررسی دسترسی پنل مدیریت...
        </div>
      </main>
    );
  }

  if (!admin) {
    return (
      <main className="admin-theme min-h-[calc(100vh-5rem)] flex items-center justify-center p-4 relative overflow-hidden">
        {themeStyles}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[420px]"
          style={{
            background:
              "radial-gradient(ellipse 65% 55% at 50% 10%, var(--ad-glow), transparent 72%)",
          }}
        />
        <form
          onSubmit={handleLogin}
          className="relative z-10 w-full max-w-md rounded-3xl border p-8 space-y-5"
          style={{
            backgroundColor: "var(--ad-surface)",
            borderColor: "var(--ad-border-strong)",
            boxShadow: "var(--ad-shadow)",
          }}
        >
          <div className="text-center space-y-2">
            <img src="/vonar-logo.png" alt="وُنار" className="mx-auto h-16 w-auto object-contain" />
            <h1 className="text-xl font-extrabold" style={{ color: "var(--ad-title)" }}>
              پنل مدیریت وُنار
            </h1>
            <p className="text-xs" style={{ color: "var(--ad-subtitle)" }}>
              ورود ویژه مدیران و <span className="font-mono">Super Admin</span>
            </p>
          </div>
          {loginError && (
            <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-2.5 text-xs text-red-400">
              {loginError}
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold mb-1.5" style={{ color: "var(--ad-subtitle)" }}>
              نام کاربری
            </label>
            <input
              type="text"
              dir="ltr"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="superadmin"
              className="ad-input w-full px-3.5 py-2.5 text-sm text-left font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5" style={{ color: "var(--ad-subtitle)" }}>
              رمز عبور
            </label>
            <input
              type="password"
              dir="ltr"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="ad-input w-full px-3.5 py-2.5 text-sm text-left font-mono"
            />
          </div>
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold cursor-pointer"
            style={{
              background: "linear-gradient(270deg, #7C2233 0%, #5E1624 100%)",
              color: "#FFF8EC",
            }}
          >
            <User className="h-4 w-4" /> ورود به پنل مدیریت
          </button>
          <div className="text-center">
            <Link href="/" className="text-xs hover:underline" style={{ color: "var(--ad-meta)" }}>
              ← بازگشت به سایت عمومی
            </Link>
          </div>
        </form>
      </main>
    );
  }

  const menu: Array<{ id: Tab; label: string; icon: React.ReactNode }> = [
    { id: "dashboard", label: "داشبورد آمار", icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: "photos", label: "عکس یلدایی", icon: <Camera className="h-4 w-4" /> },
    { id: "riddles", label: "داوری یلداتون", icon: <Award className="h-4 w-4" /> },
    { id: "lottery", label: "قرعه‌کشی و برندگان", icon: <Trophy className="h-4 w-4" /> },
    { id: "users", label: "کاربران", icon: <Users className="h-4 w-4" /> },
    { id: "content", label: "مدیریت محتوا", icon: <BookOpen className="h-4 w-4" /> },
    { id: "settings", label: "تنظیمات مسابقات", icon: <Settings className="h-4 w-4" /> },
    { id: "logs", label: "گزارش فعالیت‌ها", icon: <ClipboardList className="h-4 w-4" /> },
  ];

  return (
    <div className="admin-theme min-h-[calc(100vh-5rem)] flex flex-col lg:flex-row relative overflow-hidden">
      {themeStyles}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[360px]"
        style={{
          background:
            "radial-gradient(ellipse 65% 55% at 50% 0%, var(--ad-glow), transparent 72%)",
        }}
      />

      <aside
        className="relative z-10 lg:w-64 p-5 flex flex-col justify-between shrink-0 border-b lg:border-b-0 lg:border-l"
        style={{
          backgroundColor: "var(--ad-sidebar)",
          borderColor: "var(--ad-border)",
        }}
      >
        <div>
          <div
            className="flex items-center gap-3 pb-5 border-b"
            style={{ borderColor: "var(--ad-border)" }}
          >
            <img
              src="/vonar-logo.png"
              alt="وُنار"
              className="h-10 w-auto object-contain shrink-0"
            />
            <div className="min-w-0">
              <p className="font-bold text-sm truncate" style={{ color: "var(--ad-title)" }}>
                {admin.fullName}
              </p>
              <span
                className="inline-block mt-0.5 text-[10px] font-mono rounded-md px-2 py-0.5 border"
                style={{
                  backgroundColor: "var(--ad-card)",
                  borderColor: "var(--ad-border)",
                  color: "var(--ad-meta)",
                }}
              >
                {admin.role}
              </span>
            </div>
          </div>

          <nav className="mt-5 space-y-1.5">
            {menu.map((m) => {
              const active = tab === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setTab(m.id)}
                  className="w-full flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-bold transition-all cursor-pointer"
                  style={
                    active
                      ? {
                          background: "linear-gradient(270deg, #7C2233 0%, #5E1624 100%)",
                          color: "#FFF8EC",
                          boxShadow: "0 8px 18px -8px rgba(100, 30, 43, 0.5)",
                        }
                      : {
                          color: "var(--ad-subtitle)",
                        }
                  }
                >
                  {m.icon}
                  <span>{m.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div
          className="mt-8 pt-4 border-t space-y-2"
          style={{ borderColor: "var(--ad-border)" }}
        >
          <Link
            href="/"
            className="block text-center rounded-xl border py-2 text-xs font-semibold transition-colors"
            style={{
              backgroundColor: "var(--ad-card)",
              borderColor: "var(--ad-border)",
              color: "var(--ad-title)",
            }}
          >
            مشاهده سایت عمومی
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-bold cursor-pointer transition-colors"
            style={{
              backgroundColor: "rgba(168, 50, 70, 0.12)",
              borderColor: "rgba(168, 50, 70, 0.3)",
              color: "var(--ad-pomegranate)",
            }}
          >
            <LogOut className="h-3.5 w-3.5" /> خروج از پنل
          </button>
        </div>
      </aside>

      <main className="relative z-10 flex-1 min-w-0 p-3 sm:p-5 lg:p-6 sm:p-8 space-y-6 overflow-x-hidden">
        {toast && (
          <div
            className="rounded-2xl border px-4 py-3 text-sm font-bold shadow"
            style={{
              backgroundColor: "var(--ad-green-bg)",
              borderColor: "var(--ad-green-text)",
              color: "var(--ad-green-text)",
            }}
          >
            {toast}
          </div>
        )}

        {tab === "dashboard" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="text-2xl font-extrabold" style={{ color: "var(--ad-title)" }}>
                داشبورد مدیریت وُنار
              </h1>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => refreshAll()}
                  disabled={loadingData}
                  className="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold cursor-pointer disabled:opacity-60"
                  style={{
                    backgroundColor: "var(--ad-card)",
                    borderColor: "var(--ad-border)",
                    color: "var(--ad-title)",
                  }}
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loadingData ? "animate-spin" : ""}`} />
                  بروزرسانی
                </button>
                <a
                  href="/api/admin/export?type=eligible-photos"
                  className="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold"
                  style={{
                    backgroundColor: "var(--ad-card)",
                    borderColor: "var(--ad-border)",
                    color: "var(--ad-subtitle)",
                  }}
                >
                  <Download className="h-3.5 w-3.5" /> خروجی اکسل عکس یلدایی
                </a>
                <a
                  href="/api/admin/export?type=riddle-leaderboard"
                  className="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold"
                  style={{
                    backgroundColor: "var(--ad-card)",
                    borderColor: "var(--ad-border)",
                    color: "var(--ad-subtitle)",
                  }}
                >
                  <Download className="h-3.5 w-3.5" /> خروجی اکسل جدول یلداتون
                </a>
              </div>
            </div>

            {!overview ? (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="rounded-3xl border p-5 space-y-3 animate-pulse"
                    style={{
                      backgroundColor: "var(--ad-surface)",
                      borderColor: "var(--ad-border)",
                    }}
                  >
                    <div className="h-3 w-1/2 rounded" style={{ backgroundColor: "var(--ad-surface-alt)" }} />
                    <div className="h-8 w-1/3 rounded" style={{ backgroundColor: "var(--ad-surface-alt)" }} />
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: "کل کاربران ثبت‌نامی", val: overview.stats?.totalUsers ?? 0 },
                  { label: "عکس‌های در انتظار تأیید", val: overview.stats?.pendingPhotos ?? 0 },
                  { label: "عکس‌های واجد شرایط قرعه‌کشی", val: overview.stats?.eligibleEntries ?? 0 },
                  {
                    label: "شرکت‌کنندگان یلداتون",
                    val: overview.stats?.yaldatonParticipants ?? overview.stats?.riddleParticipants ?? 0,
                  },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className="rounded-3xl border p-5"
                    style={{
                      backgroundColor: "var(--ad-surface)",
                      borderColor: "var(--ad-border-strong)",
                      boxShadow: "var(--ad-shadow)",
                    }}
                  >
                    <p className="text-xs font-medium" style={{ color: "var(--ad-subtitle)" }}>
                      {kpi.label}
                    </p>
                    <p className="mt-2 text-3xl font-extrabold" style={{ color: "var(--ad-title)" }}>
                      {toPersianDigits(kpi.val)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === "photos" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="text-xl font-extrabold" style={{ color: "var(--ad-title)" }}>
                مدیریت و تأیید عکس‌های یلدایی
              </h1>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={photoSearch}
                  onChange={(e) => setPhotoSearch(e.target.value)}
                  placeholder="جست‌وجو نام، نام کاربری یا عنوان..."
                  className="ad-input w-56 px-3.5 py-2 text-xs"
                />
                <select
                  value={photoFilter}
                  onChange={(e) => {
                    const val = e.target.value;
                    setPhotoFilter(val);
                    refreshAll(val);
                  }}
                  className="ad-input w-40 px-3 py-2 text-xs"
                >
                  <option value="PENDING">در انتظار تأیید</option>
                  <option value="APPROVED">تأییدشده</option>
                  <option value="REJECTED">ردشده</option>
                  <option value="">همه وضعیت‌ها</option>
                </select>
                <button
                  type="button"
                  onClick={() => refreshAll()}
                  className="rounded-xl px-4 py-2 text-xs font-bold cursor-pointer"
                  style={{
                    background: "linear-gradient(270deg, #7C2233 0%, #5E1624 100%)",
                    color: "#FFF8EC",
                  }}
                >
                  اعمال فیلتر
                </button>
              </div>
            </div>

            {photos.length === 0 ? (
              <div
                className="rounded-3xl border p-10 text-center text-sm"
                style={{
                  backgroundColor: "var(--ad-surface)",
                  borderColor: "var(--ad-border)",
                  color: "var(--ad-subtitle)",
                }}
              >
                عکسی با این فیلتر یافت نشد.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                {photos.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-3xl border overflow-hidden flex flex-col justify-between"
                    style={{
                      backgroundColor: "var(--ad-surface)",
                      borderColor: "var(--ad-border-strong)",
                      boxShadow: "var(--ad-shadow)",
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => setPreviewPhoto(p)}
                      className="relative group block w-full overflow-hidden cursor-zoom-in text-right"
                      title="مشاهده کامل عکس"
                    >
                      <img
                        src={p.imageUrl}
                        alt={p.title || "عکس"}
                        className="h-48 w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <span
                        className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-sm transition-opacity opacity-90 group-hover:opacity-100"
                        style={{ backgroundColor: "rgba(19, 10, 13, 0.72)" }}
                      >
                        <Maximize2 className="h-3.5 w-3.5 text-[#F2CC8B]" />
                        مشاهده کامل
                      </span>
                    </button>
                    <div className="p-4 space-y-2.5 text-xs">
                      <div className="flex justify-between items-center gap-2">
                        <span className="font-bold text-sm" style={{ color: "var(--ad-title)" }}>
                          {p.title || "بدون عنوان"}
                        </span>
                        <span
                          className="rounded-full border px-2.5 py-0.5 text-[10px] font-bold"
                          style={{
                            backgroundColor: "var(--ad-card)",
                            borderColor: "var(--ad-border)",
                            color: "var(--ad-pomegranate)",
                          }}
                        >
                          {p.status}
                        </span>
                      </div>
                      <p style={{ color: "var(--ad-subtitle)" }}>
                        ارسال‌کننده: <strong>{p.user?.displayName}</strong>{" "}
                        {(p.user?.username || p.user?.email) && (
                          <span className="font-mono opacity-80" dir="ltr">
                            ({p.user?.username || p.user?.email})
                          </span>
                        )}
                      </p>
                      {p.caption && <p style={{ color: "var(--ad-ink)" }}>{p.caption}</p>}
                      <div className="flex gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() => moderatePhoto(p.id, "APPROVED")}
                          className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl py-2 text-xs font-bold cursor-pointer"
                          style={{
                            backgroundColor: "var(--ad-green-bg)",
                            color: "var(--ad-green-text)",
                          }}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> تأیید
                        </button>
                        <button
                          type="button"
                          onClick={() => moderatePhoto(p.id, "REJECTED")}
                          className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl border py-2 text-xs font-bold cursor-pointer"
                          style={{
                            backgroundColor: "var(--ad-card)",
                            borderColor: "var(--ad-border)",
                            color: "var(--ad-meta)",
                          }}
                        >
                          <XCircle className="h-3.5 w-3.5" /> رد
                        </button>
                        <button
                          type="button"
                          onClick={() => deletePhoto(p.id)}
                          className="rounded-xl border px-2.5 cursor-pointer"
                          style={{
                            backgroundColor: "rgba(168, 50, 70, 0.1)",
                            borderColor: "rgba(168, 50, 70, 0.3)",
                            color: "var(--ad-pomegranate)",
                          }}
                          title="حذف کامل"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === "riddles" && <AdminYaldatonTab onToast={showToast} />}

        {tab === "lottery" && overview && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div
              className="rounded-3xl border p-6 space-y-4"
              style={{
                backgroundColor: "var(--ad-surface)",
                borderColor: "var(--ad-border-strong)",
                boxShadow: "var(--ad-shadow)",
              }}
            >
              <h2 className="text-lg font-extrabold flex items-center gap-2" style={{ color: "var(--ad-title)" }}>
                <Dice5 className="h-5 w-5" style={{ color: "var(--ad-pomegranate)" }} /> قرعه‌کشی عکس یلدایی
              </h2>
              <p className="text-xs leading-6" style={{ color: "var(--ad-subtitle)" }}>
                تعداد شرکت‌کنندگان واجد شرایط (دارای عکس تأییدشده):{" "}
                <strong style={{ color: "var(--ad-ink)" }}>
                  {toPersianDigits(overview.stats?.eligibleEntries ?? 0)} نفر
                </strong>
              </p>
              {overview.winners?.photoWinner && (
                <div
                  className="rounded-2xl border p-4 text-xs space-y-1"
                  style={{
                    backgroundColor: "var(--ad-card)",
                    borderColor: "var(--ad-border-strong)",
                  }}
                >
                  <p className="font-bold" style={{ color: "var(--ad-meta)" }}>
                    برنده فعلی عکس یلدایی:
                  </p>
                  <p style={{ color: "var(--ad-ink)" }}>
                    {overview.winners.photoWinner.user?.displayName}{" "}
                    <span className="font-mono opacity-80" dir="ltr">
                      {overview.winners.photoWinner.user?.email || ""}
                    </span>
                  </p>
                </div>
              )}
              <button
                type="button"
                onClick={() => runLottery("draw_photo_winner")}
                className="w-full rounded-xl py-2.5 text-xs font-bold cursor-pointer"
                style={{
                  background: "linear-gradient(270deg, #7C2233 0%, #5E1624 100%)",
                  color: "#FFF8EC",
                }}
              >
                اجرای قرعه‌کشی تصادفی و ثبت برنده
              </button>
            </div>

            <div
              className="rounded-3xl border p-6 space-y-4"
              style={{
                backgroundColor: "var(--ad-surface)",
                borderColor: "var(--ad-border-strong)",
                boxShadow: "var(--ad-shadow)",
              }}
            >
              <h2 className="text-lg font-extrabold flex items-center gap-2" style={{ color: "var(--ad-green-text)" }}>
                <Trophy className="h-5 w-5" /> نهایی‌سازی برنده یلداتون
              </h2>
              <p className="text-xs leading-6" style={{ color: "var(--ad-subtitle)" }}>
                این عملیات رتبه‌بندی را نهایی کرده و برگزیده اول را ثبت می‌کند.
              </p>
              {overview.winners?.yaldatonWinner && (
                <div
                  className="rounded-2xl border p-4 text-xs space-y-1"
                  style={{
                    backgroundColor: "var(--ad-green-bg)",
                    borderColor: "var(--ad-green-text)",
                    color: "var(--ad-green-text)",
                  }}
                >
                  <p className="font-bold">برنده ثبت‌شده یلداتون:</p>
                  <p>
                    {overview.winners.yaldatonWinner.user?.displayName} —{" "}
                    <strong>{toPersianDigits(overview.winners.yaldatonWinner.finalScore ?? 0)} امتیاز</strong>
                  </p>
                </div>
              )}
              <button
                type="button"
                onClick={() => runLottery("finalize_riddle_winner")}
                className="w-full rounded-xl border py-2.5 text-xs font-bold cursor-pointer"
                style={{
                  backgroundColor: "var(--ad-green-bg)",
                  borderColor: "var(--ad-green-text)",
                  color: "var(--ad-green-text)",
                }}
              >
                ثبت نهایی برنده یلداتون
              </button>
            </div>
          </div>
        )}

        {tab === "users" && overview && (() => {
          const uq = userQuery.trim().toLowerCase();
          /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
          const filteredUsers = (overview.users || []).filter((u: any) => {
            if (!uq) return true;
            return (
              String(u.displayName || "").toLowerCase().includes(uq) ||
              String(u.username || "").toLowerCase().includes(uq) ||
              String(u.email || "").toLowerCase().includes(uq)
            );
          });
          return (
            <div className="card-vonar p-5 space-y-4 overflow-x-auto">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <h2 className="text-lg font-bold text-[var(--ad-crimson)]">
                  کاربران ثبت‌نام‌شده ({filteredUsers.length})
                </h2>
                <div className="relative w-full sm:w-80">
                  <Search className="h-4 w-4 text-[var(--ad-muted)] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={userQuery}
                    onChange={(e) => setUserQuery(e.target.value)}
                    placeholder="جست‌وجو نام، نام کاربری یا ایمیل..."
                    className="input-vonar pr-10 pl-4 text-xs"
                  />
                </div>
              </div>

              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[var(--ad-border)] text-[var(--ad-muted)]">
                    <th className="py-3 px-3 text-right">نام نمایشی</th>
                    <th className="py-3 px-3 text-right">نام کاربری</th>
                    <th className="py-3 px-3 text-right">ایمیل</th>
                    <th className="py-3 px-3 text-center">تعداد عکس</th>
                    <th className="py-3 px-3 text-center">یلداتون</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--ad-border)]">
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-[var(--ad-muted)]">
                        کاربری با این مشخصات یافت نشد.
                      </td>
                    </tr>
                  ) : (
                    /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
                    filteredUsers.map((u: any) => (
                      <tr key={u.id}>
                        <td className="py-3 px-3 text-right font-bold">{u.displayName}</td>
                        <td className="py-3 px-3 text-right">
                          <span dir="ltr" className="inline-block font-mono">
                            {u.username || "—"}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right">
                          <span dir="ltr" className="inline-block font-mono select-all">
                            {u.email || "—"}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center">{u._count?.photoSubmissions ?? 0}</td>
                        <td className="py-3 px-3 text-center font-bold text-[var(--ad-green)]">
                          {u.hackathonEntry
                            ? u.hackathonEntry.finalScore != null
                              ? `${u.hackathonEntry.finalScore} امتیاز`
                              : "ثبت‌نام‌شده"
                            : "—"}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          );
        })()}

        



        {tab === "content" && (
          <AdminContentTab onToast={showToast} />
        )}

        

        {tab === "settings" && (
          <form onSubmit={saveSettings} className="card-vonar p-6 space-y-6 w-full">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ad-border)] pb-3">
              <h2 className="text-lg font-extrabold text-[var(--ad-crimson)]">
                تنظیمات مهلت‌ها و قوانین مسابقات (ویژه Super Admin)
              </h2>
              <span className="text-[11px] text-[var(--ad-muted)]">
                تغییرات بلافاصله روی سایت و گزارش فعالیت‌ها ثبت می‌شوند.
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {settingsList
                .filter((s) => !(s.key.endsWith("_rules") || s.value.length > 70))
                .map((s) => {
                  const idx = settingsList.findIndex((item) => item.key === s.key);
                  const isBool = s.value === "true" || s.value === "false";
                  return (
                    <div
                      key={s.key}
                      className="rounded-2xl border border-[var(--ad-border)] bg-[var(--ad-surface-alt)] p-4 space-y-2 flex flex-col justify-between"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="text-xs font-bold text-[var(--ad-text)]">{s.label}</label>
                        <span dir="ltr" className="font-mono text-[10px] text-[var(--ad-muted)]">
                          {s.key}
                        </span>
                      </div>
                      {isBool ? (
                        <select
                          value={s.value}
                          onChange={(e) => {
                            const copy = [...settingsList];
                            copy[idx] = { ...copy[idx], value: e.target.value };
                            setSettingsList(copy);
                          }}
                          className="input-vonar text-xs"
                        >
                          <option value="true">فعال (true)</option>
                          <option value="false">غیرفعال (false)</option>
                        </select>
                      ) : (
                        <input
                          type="text"
                          dir="ltr"
                          value={s.value}
                          onChange={(e) => {
                            const copy = [...settingsList];
                            copy[idx] = { ...copy[idx], value: e.target.value };
                            setSettingsList(copy);
                          }}
                          className="input-vonar text-xs font-mono text-left"
                        />
                      )}
                    </div>
                  );
                })}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {settingsList
                .filter((s) => s.key.endsWith("_rules") || s.value.length > 70)
                .map((s) => {
                  const idx = settingsList.findIndex((item) => item.key === s.key);
                  return (
                    <div
                      key={s.key}
                      className="rounded-2xl border border-[var(--ad-border)] bg-[var(--ad-surface-alt)] p-4 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="text-xs font-bold text-[var(--ad-text)]">{s.label}</label>
                        <span dir="ltr" className="font-mono text-[10px] text-[var(--ad-muted)]">
                          {s.key}
                        </span>
                      </div>
                      <textarea
                        rows={4}
                        value={s.value}
                        onChange={(e) => {
                          const copy = [...settingsList];
                          copy[idx] = { ...copy[idx], value: e.target.value };
                          setSettingsList(copy);
                        }}
                        className="input-vonar text-xs leading-6"
                      />
                    </div>
                  );
                })}
            </div>

            <div className="flex justify-end pt-2">
              <button type="submit" className="btn-primary px-8">ذخیره تنظیمات</button>
            </div>
          </form>
        )}

        

        

        {tab === "logs" && overview && (() => {
          const ACTION_LABELS: Record<string, { label: string; tone: string }> = {
            ADMIN_LOGIN: { label: "ورود مدیر به پنل", tone: "bg-[var(--ad-green)]/15 text-[var(--ad-green)]" },
            LOGIN: { label: "ورود مدیر به پنل", tone: "bg-[var(--ad-green)]/15 text-[var(--ad-green)]" },
            PHOTO_APPROVED: { label: "تأیید عکس یلدایی", tone: "bg-[var(--ad-green)]/15 text-[var(--ad-green)]" },
            PHOTO_REJECTED: { label: "رد عکس یلدایی", tone: "bg-red-500/15 text-red-500" },
            PHOTO_DELETED: { label: "حذف عکس یلدایی", tone: "bg-red-500/15 text-red-500" },
            YALDATON_EVALUATED: { label: "ثبت داوری یلداتون", tone: "bg-[var(--ad-green)]/15 text-[var(--ad-green)]" },
            PHOTO_LOTTERY_DRAWN: { label: "اجرای قرعه‌کشی مسابقه عکس", tone: "bg-amber-500/15 text-amber-500" },
            RIDDLE_WINNER_FINALIZED: { label: "ثبت برنده یلداتون", tone: "bg-amber-500/15 text-amber-500" },
            YALDATON_WINNER_FINALIZED: { label: "ثبت برنده یلداتون", tone: "bg-amber-500/15 text-amber-500" },
            POEM_CREATED: { label: "افزودن شعر جدید", tone: "bg-[var(--ad-crimson)]/15 text-[var(--ad-crimson)]" },
            FACT_CREATED: { label: "افزودن دانستنی یا چیستان", tone: "bg-[var(--ad-crimson)]/15 text-[var(--ad-crimson)]" },
            CARD_CREATED: { label: "افزودن کارت تبریک", tone: "bg-[var(--ad-crimson)]/15 text-[var(--ad-crimson)]" },
            CONTENT_DELETED: { label: "حذف محتوا", tone: "bg-red-500/15 text-red-500" },
            SETTINGS_UPDATED: { label: "به‌روزرسانی تنظیمات مسابقات", tone: "bg-amber-500/15 text-amber-500" },
          };
          const TARGET_LABELS: Record<string, string> = {
            Admin: "مدیر",
            PhotoSubmission: "عکس یلدایی",
            PhotoContestEntry: "شرکت‌کننده عکس",
            HackathonEntry: "پروژه یلداتون",
            Poem: "شعر",
            poem: "شعر",
            YaldaFact: "دانستنی / چیستان",
            fact: "دانستنی / چیستان",
            GreetingCard: "کارت تبریک",
            card: "کارت تبریک",
            ContestSetting: "تنظیمات مسابقات",
          };
          return (
            <div className="card-vonar p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-[var(--ad-crimson)]">
                  گزارش فعالیت مدیران ({overview.logs.length})
                </h2>
                <span className="text-[11px] text-[var(--ad-muted)]">
                  نمایش ۴۰ رویداد اخیر به ترتیب جدیدترین
                </span>
              </div>
              <div className="space-y-2.5 text-xs">
                {overview.logs.length === 0 ? (
                  <p className="text-center text-[var(--ad-muted)] py-6">هنوز فعالیتی ثبت نشده است.</p>
                ) : (
                  /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
                  overview.logs.map((l: any) => {
                    const meta = ACTION_LABELS[l.action] || {
                      label: l.action,
                      tone: "bg-[var(--ad-crimson)]/15 text-[var(--ad-crimson)]",
                    };
                    const targetFa = TARGET_LABELS[l.targetType] || l.targetType;
                    const extra =
                      l.details?.winnerName ||
                      l.details?.title ||
                      (Array.isArray(l.details?.keys) ? `${l.details.keys.length} کلید` : null);
                    return (
                      <div
                        key={l.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--ad-border)] bg-[var(--ad-surface-alt)] px-4 py-3"
                      >
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className={`rounded-full px-3 py-1 text-[11px] font-bold ${meta.tone}`}>
                            {meta.label}
                          </span>
                          <span className="font-bold text-[var(--ad-text)]">
                            {l.admin?.fullName || "مدیر"}
                          </span>
                          <span className="text-[var(--ad-muted)]">• بخش: {targetFa}</span>
                          {extra && (
                            <span className="text-[11px] text-[var(--ad-muted)]">({extra})</span>
                          )}
                        </div>
                        <div className="flex items-center gap-3 text-[11px] text-[var(--ad-muted)]">
                          <span dir="ltr">{new Date(l.createdAt).toLocaleString("fa-IR")}</span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })()}
      </main>
      {previewPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 backdrop-blur-sm"
          style={{ backgroundColor: "rgba(10, 5, 7, 0.86)" }}
          onClick={() => setPreviewPhoto(null)}
        >
          <div
            className="relative w-full max-w-4xl rounded-3xl border p-4 sm:p-6 space-y-4 max-h-[92vh] flex flex-col"
            style={{
              backgroundColor: "var(--ad-surface)",
              borderColor: "var(--ad-border-strong)",
              boxShadow: "var(--ad-shadow)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-base sm:text-lg font-extrabold truncate" style={{ color: "var(--ad-title)" }}>
                  {previewPhoto.title || "بدون عنوان"}
                </h2>
                <p className="text-xs mt-0.5" style={{ color: "var(--ad-subtitle)" }}>
                  ارسال‌کننده: <strong>{previewPhoto.user?.displayName}</strong>{" "}
                  {(previewPhoto.user?.username || previewPhoto.user?.email) && (
                    <span className="font-mono opacity-80" dir="ltr">
                      ({previewPhoto.user?.username || previewPhoto.user?.email})
                    </span>
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewPhoto(null)}
                className="rounded-xl border p-2 cursor-pointer transition-colors"
                style={{
                  backgroundColor: "var(--ad-card)",
                  borderColor: "var(--ad-border)",
                  color: "var(--ad-title)",
                }}
                aria-label="بستن پیش‌نمایش"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div
              className="flex-1 min-h-0 flex items-center justify-center rounded-2xl border p-2 overflow-hidden"
              style={{
                backgroundColor: "var(--ad-card)",
                borderColor: "var(--ad-border)",
              }}
            >
              <img
                src={previewPhoto.imageUrl}
                alt={previewPhoto.title || "پیش‌نمایش کامل عکس"}
                className="max-h-[62vh] w-auto max-w-full object-contain rounded-xl"
              />
            </div>

            {previewPhoto.caption && (
              <p
                className="rounded-2xl border px-4 py-3 text-xs sm:text-sm leading-6"
                style={{
                  backgroundColor: "var(--ad-card)",
                  borderColor: "var(--ad-border)",
                  color: "var(--ad-ink)",
                }}
              >
                {previewPhoto.caption}
              </p>
            )}

            <div className="flex flex-wrap gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => moderatePhoto(previewPhoto.id, "APPROVED")}
                className="flex-1 min-w-[120px] inline-flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold cursor-pointer"
                style={{
                  backgroundColor: "var(--ad-green-bg)",
                  color: "var(--ad-green-text)",
                }}
              >
                <CheckCircle2 className="h-4 w-4" /> تأیید و انتشار
              </button>
              <button
                type="button"
                onClick={() => moderatePhoto(previewPhoto.id, "REJECTED")}
                className="flex-1 min-w-[120px] inline-flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-bold cursor-pointer"
                style={{
                  backgroundColor: "var(--ad-card)",
                  borderColor: "var(--ad-border)",
                  color: "var(--ad-meta)",
                }}
              >
                <XCircle className="h-4 w-4" /> رد کردن
              </button>
              <button
                type="button"
                onClick={() => deletePhoto(previewPhoto.id)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border px-4 py-2.5 text-xs font-bold cursor-pointer"
                style={{
                  backgroundColor: "rgba(168, 50, 70, 0.1)",
                  borderColor: "rgba(168, 50, 70, 0.3)",
                  color: "var(--ad-pomegranate)",
                }}
              >
                <Trash2 className="h-4 w-4" /> حذف
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
