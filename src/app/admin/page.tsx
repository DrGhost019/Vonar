"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  LayoutDashboard,
  Camera,
  HelpCircle,
  Trophy,
  Users,
  Gamepad2,
  BookOpen,
  Settings,
  ClipboardList,
  LogOut,
  Download,
  CheckCircle2,
  XCircle,
  Trash2,
  Dice5,
  Plus,
} from "lucide-react";

type Tab =
  | "dashboard"
  | "photos"
  | "riddles"
  | "lottery"
  | "users"
  | "rooms"
  | "content"
  | "settings"
  | "logs";

interface AdminUser {
  adminId: string;
  username: string;
  fullName: string;
  role: "SUPER_ADMIN" | "ADMIN";
}

export default function AdminPage() {
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [checking, setChecking] = useState(true);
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
  const [photoFilter, setPhotoFilter] = useState("");
  const [photoSearch, setPhotoSearch] = useState("");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [riddlesData, setRiddlesData] = useState<{ riddles: any[]; scores: any[] }>({
    riddles: [],
    scores: [],
  });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [contentData, setContentData] = useState<{ poems: any[]; facts: any[] }>({
    poems: [],
    facts: [],
  });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [settingsList, setSettingsList] = useState<any[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  // New riddle form
  const [newRiddleQ, setNewRiddleQ] = useState("");
  const [newRiddleAns, setNewRiddleAns] = useState("");
  const [newRiddleHint, setNewRiddleHint] = useState("");

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  }

  async function refreshAll() {
    const [ov, ph, rd, ct, st] = await Promise.all([
      fetch("/api/admin/overview").then((r) => r.json()),
      fetch(`/api/admin/photos?status=${photoFilter}&q=${encodeURIComponent(photoSearch)}`).then((r) => r.json()),
      fetch("/api/admin/riddles").then((r) => r.json()),
      fetch("/api/admin/content").then((r) => r.json()),
      fetch("/api/admin/settings").then((r) => r.json()),
    ]);
    setOverview(ov);
    setPhotos(ph.photos || []);
    setRiddlesData({ riddles: rd.riddles || [], scores: rd.scores || [] });
    setContentData({ poems: ct.poems || [], facts: ct.facts || [] });
    setSettingsList(st.settings || []);
  }

  useEffect(() => {
    fetch("/api/admin/me")
      .then((r) => r.json())
      .then((d) => {
        setAdmin(d.admin);
        if (d.admin) refreshAll();
      })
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
    const data = await res.json();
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
      showToast(status === "APPROVED" ? "عکس تأیید و در گالری منتشر شد." : "عکس رد شد.");
      await refreshAll();
    }
  }

  async function deletePhoto(id: string) {
    if (!confirm("آیا از حذف کامل این عکس مطمئن هستید؟")) return;
    const res = await fetch(`/api/admin/photos?id=${id}`, { method: "DELETE" });
    if (res.ok) {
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
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "خطا در اجرای عملیات");
      return;
    }
    showToast("برنده با موفقیت انتخاب و در گزارش فعالیت مدیران ثبت شد!");
    await refreshAll();
  }

  async function addRiddle(e: React.FormEvent) {
    e.preventDefault();
    const acceptedAnswers = newRiddleAns
      .split("،")
      .flatMap((x) => x.split(","))
      .map((s) => s.trim())
      .filter(Boolean);
    const res = await fetch("/api/admin/riddles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        question: newRiddleQ,
        acceptedAnswers,
        hint: newRiddleHint || undefined,
        points: 10,
        timeLimitSec: 60,
        orderIndex: riddlesData.riddles.length + 1,
      }),
    });
    if (res.ok) {
      setNewRiddleQ("");
      setNewRiddleAns("");
      setNewRiddleHint("");
      showToast("چیستان جدید اضافه شد.");
      await refreshAll();
    }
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
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "خطا در ذخیره تنظیمات");
      return;
    }
    showToast("تنظیمات با موفقیت ذخیره شد.");
    await refreshAll();
  }

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#231216] text-vonar-cream">
        در حال بررسی دسترسی پنل مدیریت...
      </div>
    );
  }

  if (!admin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#231216] via-[#4B141E] to-[#1A0D10] p-4">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-md rounded-3xl bg-white p-8 shadow-2xl space-y-5"
        >
          <div className="text-center">
            <img src="/vonar-logo.png" alt="وُنار" className="mx-auto h-16 w-auto" />
            <h1 className="mt-3 text-xl font-extrabold text-vonar-crimson">
              پنل مدیریت وُنار
            </h1>
            <p className="text-xs text-vonar-muted mt-1">
              ورود ویژه مدیران و Super Admin
            </p>
          </div>
          {loginError && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-2.5 text-xs text-red-700">
              {loginError}
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold mb-1">نام کاربری</label>
            <input
              type="text"
              dir="ltr"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="superadmin"
              className="input-vonar text-left"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">رمز عبور</label>
            <input
              type="password"
              dir="ltr"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="input-vonar text-left"
            />
          </div>
          <button type="submit" className="btn-primary w-full py-3">
            <ShieldCheck className="h-4 w-4" /> ورود به پنل مدیریت
          </button>
          <div className="text-center">
            <Link href="/" className="text-xs text-vonar-muted hover:text-vonar-crimson">
              ← بازگشت به سایت عمومی
            </Link>
          </div>
        </form>
      </div>
    );
  }

  const menu: Array<{ id: Tab; label: string; icon: React.ReactNode }> = [
    { id: "dashboard", label: "داشبورد آمار", icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: "photos", label: "مسابقه عکس", icon: <Camera className="h-4 w-4" /> },
    { id: "riddles", label: "مسابقه چیستان", icon: <HelpCircle className="h-4 w-4" /> },
    { id: "lottery", label: "قرعه‌کشی و برندگان", icon: <Trophy className="h-4 w-4" /> },
    { id: "users", label: "کاربران", icon: <Users className="h-4 w-4" /> },
    { id: "rooms", label: "اتاق‌های بازی", icon: <Gamepad2 className="h-4 w-4" /> },
    { id: "content", label: "مدیریت محتوا", icon: <BookOpen className="h-4 w-4" /> },
    { id: "settings", label: "تنظیمات مسابقات", icon: <Settings className="h-4 w-4" /> },
    { id: "logs", label: "گزارش فعالیت‌ها", icon: <ClipboardList className="h-4 w-4" /> },
  ];

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F6F1EA]">
      {/* Sidebar */}
      <aside className="lg:w-64 bg-[#2A1016] text-vonar-cream p-5 flex flex-col justify-between shrink-0">
        <div>
          <div className="flex items-center gap-3 pb-5 border-b border-white/10">
            <div className="h-10 w-14 rounded-lg bg-white p-1 flex items-center justify-center">
              <img src="/vonar-logo.png" alt="وُنار" className="h-full w-full object-contain" />
            </div>
            <div>
              <p className="font-bold text-sm text-white">{admin.fullName}</p>
              <span className="text-[10px] rounded bg-vonar-gold/20 text-vonar-gold px-1.5 py-0.5">
                {admin.role}
              </span>
            </div>
          </div>

          <nav className="mt-5 space-y-1">
            {menu.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setTab(m.id)}
                className={`w-full flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-medium transition ${
                  tab === m.id
                    ? "bg-vonar-pomegranate text-white"
                    : "text-vonar-cream/80 hover:bg-white/10"
                }`}
              >
                {m.icon}
                {m.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="mt-8 pt-4 border-t border-white/10 space-y-2">
          <Link
            href="/"
            className="block text-center rounded-xl bg-white/10 py-2 text-xs hover:bg-white/20"
          >
            مشاهده سایت عمومی
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-red-500/20 text-red-200 py-2 text-xs hover:bg-red-500/30"
          >
            <LogOut className="h-3.5 w-3.5" /> خروج از پنل
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 p-5 sm:p-8 space-y-6 overflow-x-hidden">
        {toast && (
          <div className="rounded-xl bg-vonar-green text-white px-4 py-3 text-sm font-medium shadow">
            {toast}
          </div>
        )}

        {tab === "dashboard" && overview && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="text-2xl font-extrabold text-vonar-crimson">داشبورد مدیریت وُنار</h1>
              <div className="flex gap-2">
                <a
                  href="/api/admin/export?type=eligible-photos"
                  className="btn-secondary text-xs py-2"
                >
                  <Download className="h-3.5 w-3.5" /> خروجی CSV مسابقه عکس
                </a>
                <a
                  href="/api/admin/export?type=riddle-leaderboard"
                  className="btn-secondary text-xs py-2"
                >
                  <Download className="h-3.5 w-3.5" /> خروجی CSV جدول چیستان
                </a>
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: "کل کاربران ثبت‌نامی", val: overview.stats.totalUsers },
                { label: "عکس‌های در انتظار تأیید", val: overview.stats.pendingPhotos },
                { label: "عکس‌های واجد شرایط قرعه‌کشی", val: overview.stats.eligibleEntries },
                { label: "شرکت‌کنندگان چیستان", val: overview.stats.riddleParticipants },
              ].map((kpi) => (
                <div key={kpi.label} className="card-vonar p-5">
                  <p className="text-xs text-vonar-muted">{kpi.label}</p>
                  <p className="mt-2 text-3xl font-extrabold text-vonar-crimson">{kpi.val}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "photos" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="text-xl font-extrabold text-vonar-crimson">مدیریت و تأیید عکس‌های یلدایی</h1>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={photoSearch}
                  onChange={(e) => setPhotoSearch(e.target.value)}
                  placeholder="جست‌وجو نام، شماره یا عنوان..."
                  className="input-vonar w-56 py-1.5 text-xs"
                />
                <select
                  value={photoFilter}
                  onChange={(e) => setPhotoFilter(e.target.value)}
                  className="input-vonar w-36 py-1.5 text-xs"
                >
                  <option value="">همه وضعیت‌ها</option>
                  <option value="PENDING">در انتظار تأیید</option>
                  <option value="APPROVED">تأییدشده</option>
                  <option value="REJECTED">ردشده</option>
                </select>
                <button type="button" onClick={refreshAll} className="btn-primary text-xs py-1.5">
                  اعمال فیلتر
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {photos.map((p) => (
                <div key={p.id} className="card-vonar overflow-hidden">
                  <img src={p.imageUrl} alt={p.title || "عکس"} className="h-48 w-full object-cover" />
                  <div className="p-4 space-y-2 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-sm">{p.title || "بدون عنوان"}</span>
                      <span className="rounded-full bg-vonar-cream px-2 py-0.5 font-bold">
                        {p.status}
                      </span>
                    </div>
                    <p className="text-vonar-muted">
                      ارسال‌کننده: <strong>{p.user?.displayName}</strong> ({p.user?.phone})
                    </p>
                    {p.caption && <p className="text-vonar-ink">{p.caption}</p>}
                    <div className="flex gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => moderatePhoto(p.id, "APPROVED")}
                        className="btn-green flex-1 py-1.5 text-xs"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> تأیید
                      </button>
                      <button
                        type="button"
                        onClick={() => moderatePhoto(p.id, "REJECTED")}
                        className="btn-secondary flex-1 py-1.5 text-xs text-amber-700"
                      >
                        <XCircle className="h-3.5 w-3.5" /> رد
                      </button>
                      <button
                        type="button"
                        onClick={() => deletePhoto(p.id)}
                        className="rounded-xl border border-red-200 px-2.5 text-red-600 hover:bg-red-50"
                        title="حذف کامل"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "lottery" && overview && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="card-vonar p-6 space-y-4">
              <h2 className="text-lg font-extrabold text-vonar-crimson flex items-center gap-2">
                <Dice5 className="h-5 w-5" /> قرعه‌کشی مسابقه عکس
              </h2>
              <p className="text-xs text-vonar-muted leading-6">
                تعداد شرکت‌کنندگان واجد شرایط (دارای عکس تأییدشده):{" "}
                <strong className="text-vonar-ink">{overview.stats.eligibleEntries} نفر</strong>
              </p>
              {overview.winners?.photoWinner && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-xs space-y-1">
                  <p className="font-bold text-amber-900">برنده فعلی مسابقه عکس:</p>
                  <p>{overview.winners.photoWinner.user.displayName} — {overview.winners.photoWinner.user.phone}</p>
                </div>
              )}
              <button
                type="button"
                onClick={() => runLottery("draw_photo_winner")}
                className="btn-primary w-full"
              >
                اجرای قرعه‌کشی تصادفی و ثبت برنده
              </button>
            </div>

            <div className="card-vonar p-6 space-y-4">
              <h2 className="text-lg font-extrabold text-vonar-green flex items-center gap-2">
                <Trophy className="h-5 w-5" /> نهایی‌سازی برنده چیستان
              </h2>
              <p className="text-xs text-vonar-muted leading-6">
                این عملیات جدول امتیازات چیستان را قفل کرده و نفر اول جدول را به عنوان برنده ثبت می‌کند.
              </p>
              {overview.winners?.riddleWinner && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-xs space-y-1">
                  <p className="font-bold text-emerald-900">برنده ثبت‌شده مسابقه چیستان:</p>
                  <p>
                    {overview.winners.riddleWinner.user.displayName} ({overview.winners.riddleWinner.user.phone}) —{" "}
                    <strong>{overview.winners.riddleWinner.totalPoints} امتیاز</strong>
                  </p>
                </div>
              )}
              <button
                type="button"
                onClick={() => runLottery("finalize_riddle_winner")}
                className="btn-green w-full"
              >
                قفل امتیازات و ثبت برنده چیستان
              </button>
            </div>
          </div>
        )}

        {tab === "riddles" && (
          <div className="space-y-6">
            <form onSubmit={addRiddle} className="card-vonar p-5 space-y-3">
              <h2 className="text-base font-bold text-vonar-crimson flex items-center gap-1.5">
                <Plus className="h-4 w-4" /> افزودن چیستان جدید به مسابقه
              </h2>
              <input
                type="text"
                required
                value={newRiddleQ}
                onChange={(e) => setNewRiddleQ(e.target.value)}
                placeholder="متن سؤال چیستان..."
                className="input-vonar"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={newRiddleAns}
                  onChange={(e) => setNewRiddleAns(e.target.value)}
                  placeholder="پاسخ‌های قابل قبول (با ویرگول جدا کنید: انار، دانه‌های انار)"
                  className="input-vonar"
                />
                <input
                  type="text"
                  value={newRiddleHint}
                  onChange={(e) => setNewRiddleHint(e.target.value)}
                  placeholder="راهنمایی (اختیاری)"
                  className="input-vonar"
                />
              </div>
              <button type="submit" className="btn-primary text-xs">ذخیره چیستان</button>
            </form>

            <div className="card-vonar p-5">
              <h3 className="font-bold text-sm mb-3">فهرست چیستان‌های فعال ({riddlesData.riddles.length})</h3>
              <div className="space-y-2 text-xs">
                {riddlesData.riddles.map((r) => (
                  <div key={r.id} className="flex items-center justify-between rounded-xl bg-vonar-cream/50 p-3">
                    <div>
                      <p className="font-bold">{r.orderIndex}. {r.question}</p>
                      <p className="text-vonar-muted mt-0.5">پاسخ‌ها: {r.acceptedAnswers.join(" / ")}</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch(`/api/admin/riddles?id=${r.id}`, { method: "DELETE" });
                        refreshAll();
                      }}
                      className="text-red-600 hover:underline"
                    >
                      حذف
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === "users" && overview && (
          <div className="card-vonar p-5 overflow-x-auto">
            <h2 className="text-lg font-bold text-vonar-crimson mb-4">کاربران ثبت‌نام‌شده</h2>
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#EFE3D3] text-vonar-muted">
                  <th className="py-2 text-right">نام نمایشی</th>
                  <th className="py-2 text-right">شماره تلفن</th>
                  <th className="py-2 text-center">تعداد عکس</th>
                  <th className="py-2 text-center">امتیاز چیستان</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F5EDE1]">
                {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                {overview.users.map((u: any) => (
                  <tr key={u.id}>
                    <td className="py-2.5 font-bold">{u.displayName}</td>
                    <td className="py-2.5 font-mono" dir="ltr">{u.phone}</td>
                    <td className="py-2.5 text-center">{u._count?.photoSubmissions ?? 0}</td>
                    <td className="py-2.5 text-center font-bold text-vonar-green">
                      {u.riddleScore?.totalPoints ?? 0}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === "rooms" && overview && (
          <div className="card-vonar p-5 overflow-x-auto">
            <h2 className="text-lg font-bold text-vonar-crimson mb-4">اتاق‌های بازی اسم و فامیل</h2>
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#EFE3D3] text-vonar-muted">
                  <th className="py-2 text-right">کد اتاق</th>
                  <th className="py-2 text-right">میزبان</th>
                  <th className="py-2 text-center">وضعیت</th>
                  <th className="py-2 text-center">بازیکنان</th>
                  <th className="py-2 text-center">دورها</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F5EDE1]">
                {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                {overview.rooms.map((rm: any) => (
                  <tr key={rm.id}>
                    <td className="py-2.5 font-mono font-bold">{rm.code}</td>
                    <td className="py-2.5">{rm.hostName}</td>
                    <td className="py-2.5 text-center">{rm.status}</td>
                    <td className="py-2.5 text-center">{rm._count?.players ?? 0}</td>
                    <td className="py-2.5 text-center">{rm._count?.rounds ?? 0} / {rm.totalRounds}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === "content" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="card-vonar p-5">
              <h2 className="font-bold text-vonar-crimson mb-3">اشعار و فال حافظ ({contentData.poems.length})</h2>
              <div className="space-y-2 max-h-96 overflow-y-auto text-xs">
                {contentData.poems.map((p) => (
                  <div key={p.id} className="flex justify-between items-center rounded-xl bg-vonar-cream/50 p-2.5">
                    <span>{p.title} ({p.poet})</span>
                    <span className="text-[10px] text-vonar-muted">{p.category}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="card-vonar p-5">
              <h2 className="font-bold text-vonar-crimson mb-3">دانستنی‌ها ({contentData.facts.length})</h2>
              <div className="space-y-2 max-h-96 overflow-y-auto text-xs">
                {contentData.facts.map((f) => (
                  <div key={f.id} className="flex justify-between items-center rounded-xl bg-vonar-cream/50 p-2.5">
                    <span>{f.title}</span>
                    <span className="text-[10px] text-vonar-muted">{f.category}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === "settings" && (
          <form onSubmit={saveSettings} className="card-vonar p-6 space-y-4 max-w-3xl">
            <h2 className="text-lg font-extrabold text-vonar-crimson">
              تنظیمات مهلت‌ها و قوانین مسابقات (ویژه Super Admin)
            </h2>
            {settingsList.map((s, idx) => (
              <div key={s.key}>
                <label className="block text-xs font-bold mb-1">{s.label} ({s.key})</label>
                <input
                  type="text"
                  value={s.value}
                  onChange={(e) => {
                    const copy = [...settingsList];
                    copy[idx] = { ...copy[idx], value: e.target.value };
                    setSettingsList(copy);
                  }}
                  className="input-vonar"
                />
              </div>
            ))}
            <button type="submit" className="btn-primary">ذخیره تنظیمات</button>
          </form>
        )}

        {tab === "logs" && overview && (
          <div className="card-vonar p-5">
            <h2 className="text-lg font-bold text-vonar-crimson mb-4">گزارش فعالیت مدیران (Audit Logs)</h2>
            <div className="space-y-2 text-xs">
              {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
              {overview.logs.map((l: any) => (
                <div key={l.id} className="flex flex-wrap justify-between gap-2 rounded-xl bg-vonar-cream/50 px-3.5 py-2.5">
                  <span>
                    <strong>{l.admin?.fullName}</strong> — <span className="font-mono text-vonar-crimson">{l.action}</span> ({l.targetType})
                  </span>
                  <span className="text-vonar-muted" dir="ltr">
                    {new Date(l.createdAt).toLocaleString("fa-IR")}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
