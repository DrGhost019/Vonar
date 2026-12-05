"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Camera,
  Upload,
  CheckCircle2,
  Clock,
  XCircle,
  X,
  Trophy,
  ShieldCheck,
  Sparkles,
  ImagePlus,
  Search,
  ChevronRight,
  ChevronLeft,
  Maximize2,
  Trash2,
  Images,
} from "lucide-react";
import { OtpAuthCard } from "@/components/OtpAuthCard";

interface GalleryItem {
  id: string;
  title: string | null;
  caption: string | null;
  imageUrl: string;
  createdAt: string;
  authorName: string;
}

interface MySubmission {
  id: string;
  title: string | null;
  caption: string | null;
  imageUrl: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  rejectionReason: string | null;
}

function toPersianDigits(input: string | number): string {
  const map = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
  return String(input).replace(/\d/g, (d) => map[Number(d)]);
}

/** آیکون انار کامل و بدون دانه (هماهنگ با صفحه فال حافظ) */
function WholePomegranateIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M9.2 5.4L8.6 2.8L10.7 4L12 2.2L13.3 4L15.4 2.8L14.8 5.4"
        fill="currentColor"
        opacity="0.92"
      />
      <path
        d="M12 5C7.6 5 4.3 8.3 4.3 12.8C4.3 17.6 7.9 21.2 12 21.2C16.1 21.2 19.7 17.6 19.7 12.8C19.7 8.3 16.4 5 12 5Z"
        fill="currentColor"
      />
      <path
        d="M8.5 9.2C7.4 10.4 7 12.1 7.2 13.7"
        stroke="white"
        strokeOpacity="0.38"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function PhotoContestPage() {
  const [user, setUser] = useState<{ userId: string; displayName: string } | null>(null);
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [mySubmissions, setMySubmissions] = useState<MySubmission[]>([]);
  const [rules, setRules] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [winner, setWinner] = useState<{
    user: { displayName: string };
    submission: { title: string | null; imageUrl: string };
  } | null>(null);

  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"gallery" | "submit">("gallery");
  const [showRules, setShowRules] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  // فرم ارسال عکس
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [title, setTitle] = useState("");
  const [caption, setCaption] = useState("");
  const [consent, setConsent] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  async function loadAll() {
    try {
      const [meRes, photosRes] = await Promise.all([
        fetch("/api/auth/me", { cache: "no-store" }),
        fetch("/api/photos", { cache: "no-store" }),
      ]);
      const meData = meRes.ok ? await meRes.json().catch(() => ({})) : {};
      const photosData = photosRes.ok ? await photosRes.json().catch(() => ({})) : {};

      setUser(meData.user || null);
      setGallery(photosData.gallery || []);
      setMySubmissions(photosData.mySubmissions || []);
      setRules(photosData.contest?.rules || "");
      setIsActive(photosData.contest?.isActive ?? true);
      setWinner(photosData.contest?.winner || null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  const filteredGallery = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return gallery;
    return gallery.filter(
      (item) =>
        (item.title || "").toLowerCase().includes(q) ||
        (item.caption || "").toLowerCase().includes(q) ||
        item.authorName.toLowerCase().includes(q)
    );
  }, [gallery, searchQuery]);

  // ناوبری کیبورد برای Lightbox
  useEffect(() => {
    if (lightboxIndex === null) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setLightboxIndex(null);
      if (e.key === "ArrowLeft") {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % filteredGallery.length
        );
      }
      if (e.key === "ArrowRight") {
        setLightboxIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + filteredGallery.length) % filteredGallery.length
        );
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxIndex, filteredGallery.length]);

  function applySelectedFile(selected: File | null) {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    if (!selected) {
      setFile(null);
      setPreviewUrl(null);
      return;
    }
    setFile(selected);
    setPreviewUrl(URL.createObjectURL(selected));
    setMsg(null);
  }

  function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    applySelectedFile(e.target.files?.[0] || null);
  }

  function onDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    const dropped = e.dataTransfer.files?.[0] || null;
    if (dropped && dropped.type.startsWith("image/")) {
      applySelectedFile(dropped);
    }
  }

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    setUploading(true);
    setMsg(null);

    try {
      const fd = new FormData();
      fd.append("photo", file);
      fd.append("title", title);
      fd.append("caption", caption);
      fd.append("consent", String(consent));

      const res = await fetch("/api/photos", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "خطا در ارسال عکس");

      setMsg({ type: "ok", text: data.message });
      applySelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      setTitle("");
      setCaption("");
      setConsent(false);
      await loadAll();
    } catch (err: unknown) {
      setMsg({
        type: "err",
        text: err instanceof Error ? err.message : "خطا در آپلود تصویر",
      });
    } finally {
      setUploading(false);
    }
  }

  const statusBadge = (status: MySubmission["status"]) => {
    if (status === "APPROVED") {
      return (
        <span
          className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold"
          style={{
            backgroundColor: "var(--ph-ok-bg)",
            color: "var(--ph-ok-text)",
          }}
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          تأییدشده
        </span>
      );
    }
    if (status === "REJECTED") {
      return (
        <span
          className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold"
          style={{
            backgroundColor: "var(--ph-err-bg)",
            color: "var(--ph-err-text)",
          }}
        >
          <XCircle className="h-3.5 w-3.5" />
          ردشده
        </span>
      );
    }
    return (
      <span
        className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold"
        style={{
          backgroundColor: "var(--ph-wait-bg)",
          color: "var(--ph-wait-text)",
        }}
      >
        <Clock className="h-3.5 w-3.5" />
        در انتظار تأیید
      </span>
    );
  };

  const activeLightboxItem =
    lightboxIndex !== null ? filteredGallery[lightboxIndex] ?? null : null;

  const approvedSubmission =
    mySubmissions.find((s) => s.status === "APPROVED") || null;
  const pendingSubmission =
    mySubmissions.find((s) => s.status === "PENDING") || null;
  const lastRejectedSubmission =
    !approvedSubmission && !pendingSubmission
      ? mySubmissions.find((s) => s.status === "REJECTED") || null
      : null;

  return (
    <main className="photo-theme min-h-[calc(100vh-5rem)] py-8 sm:py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* استایل اختصاصی هماهنگ با صفحه فال حافظ و متصل به html.dark */}
      <style>{`
        .photo-theme {
          --ph-glow: rgba(213, 173, 104, 0.24);
          --ph-badge-bg: rgba(255, 253, 249, 0.94);
          --ph-badge-border: rgba(213, 173, 104, 0.5);
          --ph-badge-text: #641E2B;
          --ph-pomegranate: #A83246;
          --ph-title: #641E2B;
          --ph-subtitle: #5E4A43;
          --ph-meta: #8A6B52;
          --ph-surface: #FFFBF3;
          --ph-surface-alt: #FAF2E3;
          --ph-card: #FFFFFF;
          --ph-border: rgba(213, 173, 104, 0.36);
          --ph-border-strong: rgba(213, 173, 104, 0.58);
          --ph-ink: #3A1E24;
          --ph-accent-soft: rgba(100, 30, 43, 0.08);
          --ph-input-bg: #FFFDF9;
          --ph-input-border: rgba(213, 173, 104, 0.45);
          --ph-shadow: 0 18px 45px -18px rgba(74, 20, 30, 0.16);
          --ph-ok-bg: rgba(49, 92, 72, 0.12);
          --ph-ok-text: #27533F;
          --ph-err-bg: rgba(185, 28, 28, 0.1);
          --ph-err-text: #B91C1C;
          --ph-wait-bg: rgba(194, 132, 34, 0.14);
          --ph-wait-text: #946010;
        }

        html.dark .photo-theme {
          --ph-glow: rgba(213, 173, 104, 0.14);
          --ph-badge-bg: rgba(36, 19, 25, 0.92);
          --ph-badge-border: rgba(213, 173, 104, 0.35);
          --ph-badge-text: #F2CC8B;
          --ph-pomegranate: #E56B7F;
          --ph-title: #F8E7D2;
          --ph-subtitle: #CBB8AE;
          --ph-meta: #C5A47A;
          --ph-surface: #1C1116;
          --ph-surface-alt: #160D11;
          --ph-card: #24141A;
          --ph-border: rgba(213, 173, 104, 0.22);
          --ph-border-strong: rgba(213, 173, 104, 0.42);
          --ph-ink: #F5E8DC;
          --ph-accent-soft: rgba(213, 173, 104, 0.14);
          --ph-input-bg: #170D11;
          --ph-input-border: rgba(213, 173, 104, 0.28);
          --ph-shadow: 0 22px 55px -18px rgba(0, 0, 0, 0.65);
          --ph-ok-bg: rgba(105, 196, 157, 0.14);
          --ph-ok-text: #69C49D;
          --ph-err-bg: rgba(248, 113, 113, 0.14);
          --ph-err-text: #FCA5A5;
          --ph-wait-bg: rgba(242, 204, 139, 0.14);
          --ph-wait-text: #F2CC8B;
        }

        .photo-theme .ph-input {
          background-color: var(--ph-input-bg);
          border: 1px solid var(--ph-input-border);
          color: var(--ph-ink);
        }
        .photo-theme .ph-input::placeholder {
          color: var(--ph-meta);
          opacity: 0.72;
        }
        .photo-theme .ph-input:focus {
          outline: none;
          border-color: #D5AD68;
          box-shadow: 0 0 0 3px rgba(213, 173, 104, 0.2);
        }

        .photo-theme .card-vonar {
          background-color: var(--ph-card) !important;
          border-color: var(--ph-border) !important;
          color: var(--ph-ink) !important;
          box-shadow: var(--ph-shadow) !important;
        }
        .photo-theme .input-vonar {
          background-color: var(--ph-input-bg) !important;
          border-color: var(--ph-input-border) !important;
          color: var(--ph-ink) !important;
        }
      `}</style>

      {/* هاله نور گرم یلدایی مشابه صفحه فال حافظ */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[420px]"
        style={{
          background:
            "radial-gradient(ellipse 65% 55% at 50% 10%, var(--ph-glow), transparent 72%)",
        }}
      />

      <div className="max-w-6xl mx-auto relative z-10 space-y-8">
        {/* ================= سرصفحه صمیمی ================= */}
        <header className="text-center max-w-3xl mx-auto">
          <div
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border text-xs sm:text-sm font-medium shadow-sm mb-4"
            style={{
              backgroundColor: "var(--ph-badge-bg)",
              borderColor: "var(--ph-badge-border)",
              color: "var(--ph-badge-text)",
            }}
          >
            <WholePomegranateIcon className="w-4 h-4" />
            <span>قاب‌های شب یلدا • آلبوم خاطرات وُنار</span>
          </div>

          <h1
            className="text-3xl sm:text-4xl lg:text-[2.6rem] font-extrabold tracking-tight mb-3"
            style={{ color: "var(--ph-title)" }}
          >
            عکس یلدایی
          </h1>
          <p
            className="text-sm sm:text-base leading-relaxed max-w-2xl mx-auto"
            style={{ color: "var(--ph-subtitle)" }}
          >
            لحظه‌های گرم دورهمی، سفره یلدا و لبخندهای امشب را ثبت کن و در گالری عمومی وُنار با بقیه به اشتراک بگذار.
          </p>
        </header>

        {/* ================= بنر برنده (در صورت اعلام) ================= */}
        {winner && (
          <section
            className="rounded-3xl border p-5 sm:p-6 flex flex-col sm:flex-row items-center gap-5 relative overflow-hidden"
            style={{
              backgroundColor: "var(--ph-surface)",
              borderColor: "var(--ph-border-strong)",
              boxShadow: "var(--ph-shadow)",
            }}
          >
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#D5AD68] to-[#A87A35] text-white flex items-center justify-center shrink-0 shadow-md">
              <Trophy className="w-8 h-8" />
            </div>
            <div className="flex-1 text-center sm:text-right">
              <span
                className="inline-flex items-center gap-1.5 text-xs font-bold"
                style={{ color: "var(--ph-pomegranate)" }}
              >
                <Sparkles className="w-3.5 h-3.5" />
                برنده رسمی قاب برگزیده یلدا
              </span>
              <h2
                className="text-xl sm:text-2xl font-extrabold mt-1"
                style={{ color: "var(--ph-title)" }}
              >
                تبریک به {winner.user.displayName}!
              </h2>
              <p
                className="text-xs sm:text-sm mt-1 leading-6"
                style={{ color: "var(--ph-subtitle)" }}
              >
                برنده از طریق قرعه‌کشی شفاف میان تمام شرکت‌کنندگان واجد شرایط انتخاب شد.
              </p>
            </div>
            {winner.submission?.imageUrl && (
              <img
                src={winner.submission.imageUrl}
                alt={winner.submission.title || "عکس برنده"}
                className="w-24 h-20 rounded-2xl object-cover border shrink-0"
                style={{ borderColor: "var(--ph-border-strong)" }}
              />
            )}
          </section>
        )}

        {/* ================= نوار کنترل مدرن (تب‌ها + دکمه قوانین) ================= */}
        <div
          className="rounded-2xl border p-2.5 flex flex-wrap items-center justify-between gap-3"
          style={{
            backgroundColor: "var(--ph-surface)",
            borderColor: "var(--ph-border)",
            boxShadow: "var(--ph-shadow)",
          }}
        >
          {/* تب‌های اصلی */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setActiveTab("gallery")}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer"
              style={
                activeTab === "gallery"
                  ? {
                      background: "linear-gradient(270deg, #7C2233 0%, #5E1624 100%)",
                      color: "#FFF8EC",
                      boxShadow: "0 8px 20px -8px rgba(100, 30, 43, 0.55)",
                    }
                  : {
                      backgroundColor: "transparent",
                      color: "var(--ph-subtitle)",
                    }
              }
            >
              <Images className="w-4 h-4" />
              <span>گالری عکس‌ها</span>
              <span
                className="px-2 py-0.5 rounded-full text-[11px]"
                style={
                  activeTab === "gallery"
                    ? { backgroundColor: "rgba(255,255,255,0.18)", color: "#FFF8EC" }
                    : { backgroundColor: "var(--ph-accent-soft)", color: "var(--ph-title)" }
                }
              >
                {toPersianDigits(gallery.length)}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("submit")}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer"
              style={
                activeTab === "submit"
                  ? {
                      background: "linear-gradient(270deg, #7C2233 0%, #5E1624 100%)",
                      color: "#FFF8EC",
                      boxShadow: "0 8px 20px -8px rgba(100, 30, 43, 0.55)",
                    }
                  : {
                      backgroundColor: "transparent",
                      color: "var(--ph-subtitle)",
                    }
              }
            >
              <ImagePlus className="w-4 h-4" />
              <span>ارسال عکس یلدایی</span>
              {mySubmissions.length > 0 && (
                <span
                  className="px-2 py-0.5 rounded-full text-[11px]"
                  style={
                    activeTab === "submit"
                      ? { backgroundColor: "rgba(255,255,255,0.18)", color: "#FFF8EC" }
                      : { backgroundColor: "var(--ph-accent-soft)", color: "var(--ph-title)" }
                  }
                >
                  {toPersianDigits(mySubmissions.length)}
                </span>
              )}
            </button>
          </div>

          {/* سمت چپ نوار کنترل: قوانین + نام کاربر واردشده */}
          <div className="flex items-center gap-2.5">
            {user && (
              <span
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium"
                style={{
                  backgroundColor: "var(--ph-accent-soft)",
                  color: "var(--ph-title)",
                }}
              >
                <Camera className="w-3.5 h-3.5" />
                {user.displayName}
              </span>
            )}

            {rules && (
              <button
                type="button"
                onClick={() => setShowRules((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer"
                style={{
                  backgroundColor: showRules
                    ? "var(--ph-accent-soft)"
                    : "var(--ph-card)",
                  borderColor: "var(--ph-border)",
                  color: "var(--ph-title)",
                }}
              >
                <ShieldCheck className="w-4 h-4" style={{ color: "var(--ph-pomegranate)" }} />
                <span>قوانین و حریم خصوصی</span>
              </button>
            )}
          </div>
        </div>

        {/* پنل کشویی قوانین */}
        {rules && showRules && (
          <div
            className="rounded-2xl border p-5 sm:p-6 transition-all"
            style={{
              backgroundColor: "var(--ph-surface-alt)",
              borderColor: "var(--ph-border-strong)",
            }}
          >
            <div className="flex items-center justify-between mb-2">
              <h2
                className="text-sm font-extrabold flex items-center gap-2"
                style={{ color: "var(--ph-title)" }}
              >
                <ShieldCheck className="w-4 h-4" style={{ color: "var(--ph-pomegranate)" }} />
                قوانین و حریم خصوصی عکس یلدایی
              </h2>
              <button
                type="button"
                onClick={() => setShowRules(false)}
                className="p-1 rounded-lg opacity-70 hover:opacity-100 cursor-pointer"
                style={{ color: "var(--ph-meta)" }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p
              className="text-sm leading-8 whitespace-pre-line"
              style={{ color: "var(--ph-ink)" }}
            >
              {rules}
            </p>
          </div>
        )}

        {/* ================= بخش ۱: گالری عمومی عکس‌های یلدایی ================= */}
        {activeTab === "gallery" && (
          <section className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2
                  className="text-xl sm:text-2xl font-extrabold"
                  style={{ color: "var(--ph-title)" }}
                >
                  گالری قاب‌های تأییدشده
                </h2>
                <p
                  className="text-xs sm:text-sm mt-1"
                  style={{ color: "var(--ph-meta)" }}
                >
                  روی هر عکس کلیک کن تا در نمای بزرگ و کامل ببینی
                </p>
              </div>

              <div className="relative w-full sm:w-72">
                <Search
                  className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  style={{ color: "var(--ph-meta)" }}
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="جستجو در عنوان یا نام عکاس..."
                  className="ph-input w-full rounded-xl py-2.5 pr-10 pl-4 text-sm"
                />
              </div>
            </div>

            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div
                    key={n}
                    className="rounded-3xl border overflow-hidden animate-pulse"
                    style={{
                      backgroundColor: "var(--ph-surface)",
                      borderColor: "var(--ph-border)",
                    }}
                  >
                    <div
                      className="aspect-[4/3]"
                      style={{ backgroundColor: "var(--ph-surface-alt)" }}
                    />
                    <div className="p-5 space-y-2.5">
                      <div
                        className="h-4 w-2/3 rounded-lg"
                        style={{ backgroundColor: "var(--ph-surface-alt)" }}
                      />
                      <div
                        className="h-3 w-1/2 rounded-lg"
                        style={{ backgroundColor: "var(--ph-surface-alt)" }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredGallery.length === 0 ? (
              <div
                className="rounded-3xl border p-12 text-center space-y-4"
                style={{
                  backgroundColor: "var(--ph-surface)",
                  borderColor: "var(--ph-border)",
                }}
              >
                <div
                  className="mx-auto w-14 h-14 rounded-2xl flex items-center justify-center"
                  style={{
                    backgroundColor: "var(--ph-accent-soft)",
                    color: "var(--ph-pomegranate)",
                  }}
                >
                  <Camera className="w-7 h-7" />
                </div>
                <div className="space-y-1">
                  <p
                    className="text-base font-bold"
                    style={{ color: "var(--ph-title)" }}
                  >
                    {searchQuery
                      ? "عکسی با این عبارت پیدا نشد"
                      : "هنوز عکسی در گالری منتشر نشده است"}
                  </p>
                  <p
                    className="text-xs sm:text-sm"
                    style={{ color: "var(--ph-meta)" }}
                  >
                    {searchQuery
                      ? "عبارت دیگری را امتحان کن یا جستجو را پاک کن."
                      : "اولین نفری باش که قاب یلدایی‌اش را در وُنار ثبت می‌کند!"}
                  </p>
                </div>
                {!searchQuery && (
                  <button
                    type="button"
                    onClick={() => setActiveTab("submit")}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-l from-[#7C2233] to-[#5E1624] text-[#FFF8EC] text-sm font-bold shadow-md cursor-pointer"
                  >
                    <ImagePlus className="w-4 h-4" />
                    <span>ارسال اولین عکس یلدایی</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredGallery.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setLightboxIndex(idx)}
                    className="group rounded-3xl border overflow-hidden text-right transition-all duration-300 hover:-translate-y-1 cursor-pointer flex flex-col"
                    style={{
                      backgroundColor: "var(--ph-card)",
                      borderColor: "var(--ph-border)",
                      boxShadow: "var(--ph-shadow)",
                    }}
                  >
                    <div
                      className="relative aspect-[4/3] w-full overflow-hidden"
                      style={{ backgroundColor: "var(--ph-surface-alt)" }}
                    >
                      <img
                        src={item.imageUrl}
                        alt={item.title || "عکس یلدایی"}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/0 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end justify-between p-4">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 text-[#641E2B] text-xs font-bold shadow">
                          <Maximize2 className="w-3.5 h-3.5" />
                          مشاهده کامل
                        </span>
                      </div>
                    </div>

                    <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                      <div>
                        <h3
                          className="font-extrabold text-base truncate"
                          style={{ color: "var(--ph-title)" }}
                        >
                          {item.title || "خاطره یلدایی"}
                        </h3>
                        {item.caption && (
                          <p
                            className="mt-1.5 text-xs sm:text-sm leading-6 line-clamp-2"
                            style={{ color: "var(--ph-subtitle)" }}
                          >
                            {item.caption}
                          </p>
                        )}
                      </div>

                      <div
                        className="pt-3 border-t flex items-center justify-between text-xs"
                        style={{ borderColor: "var(--ph-border)" }}
                      >
                        <span
                          className="inline-flex items-center gap-1.5 font-semibold"
                          style={{ color: "var(--ph-pomegranate)" }}
                        >
                          <WholePomegranateIcon className="w-3.5 h-3.5" />
                          {item.authorName}
                        </span>
                        <span style={{ color: "var(--ph-meta)" }}>قاب یلدا</span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>
        )}

        {/* ================= بخش ۲: استودیوی ارسال عکس و وضعیت ارسال‌ها ================= */}
        {activeTab === "submit" && (
          <section>
            {!user ? (
              <div
                className="rounded-[28px] border p-6 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
                style={{
                  backgroundColor: "var(--ph-surface)",
                  borderColor: "var(--ph-border-strong)",
                  boxShadow: "var(--ph-shadow)",
                }}
              >
                <div className="lg:col-span-6 space-y-6">
                  <div className="space-y-2">
                    <span
                      className="inline-flex items-center gap-1.5 text-xs font-bold"
                      style={{ color: "var(--ph-pomegranate)" }}
                    >
                      <Sparkles className="w-4 h-4" />
                      حضور در آلبوم و قرعه‌کشی یلدا
                    </span>
                    <h2
                      className="text-2xl sm:text-3xl font-extrabold leading-snug"
                      style={{ color: "var(--ph-title)" }}
                    >
                      خاطره‌ات را در قاب یلدای وُنار ماندگار کن
                    </h2>
                    <p
                      className="text-sm leading-8"
                      style={{ color: "var(--ph-subtitle)" }}
                    >
                      برای ارسال عکس یلدایی و شرکت در قرعه‌کشی، وارد حساب کاربریت شو یا در چند ثانیه ثبت‌نام کن.
                    </p>
                  </div>

                  <div className="space-y-3">
                    {[
                      {
                        step: "۱",
                        title: "ورود یا ثبت‌نام در وُنار",
                        desc: "هر حساب کاربری به‌عنوان یک شرکت‌کننده در قرعه‌کشی ثبت می‌شود.",
                      },
                      {
                        step: "۲",
                        title: "بارگذاری عکس یلدایی",
                        desc: "تصویر سفره، دورهمی یا حس‌وحال یلدایی خودت را با یک عنوان کوتاه بفرست.",
                      },
                      {
                        step: "۳",
                        title: "انتشار در گالری و قرعه‌کشی",
                        desc: "پس از تأیید، عکست در گالری نمایش داده می‌شود و وارد قرعه‌کشی می‌شوی.",
                      },
                    ].map((item) => (
                      <div
                        key={item.step}
                        className="rounded-2xl border p-4 flex items-start gap-3.5"
                        style={{
                          backgroundColor: "var(--ph-card)",
                          borderColor: "var(--ph-border)",
                        }}
                      >
                        <span className="w-7 h-7 rounded-xl bg-gradient-to-br from-[#7C2233] to-[#5E1624] text-[#F8DCA4] text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                          {item.step}
                        </span>
                        <div>
                          <p
                            className="text-sm font-bold"
                            style={{ color: "var(--ph-title)" }}
                          >
                            {item.title}
                          </p>
                          <p
                            className="text-xs mt-1 leading-6"
                            style={{ color: "var(--ph-meta)" }}
                          >
                            {item.desc}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-6">
                  <OtpAuthCard
                    title="ورود برای ارسال عکس یلدایی"
                    subtitle="وارد حساب کاربریت شو یا ثبت‌نام کن تا استودیوی ارسال عکس برایت باز شود."
                    onVerified={(u) => {
                      setUser(u);
                      loadAll();
                    }}
                  />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* ستون راست — ۷ ستون */}
                <div
                  className="lg:col-span-7 rounded-[26px] border p-6 sm:p-7"
                  style={{
                    backgroundColor: "var(--ph-surface)",
                    borderColor: "var(--ph-border-strong)",
                    boxShadow: "var(--ph-shadow)",
                  }}
                >
                  <div
                    className="flex items-center justify-between pb-4 mb-5 border-b"
                    style={{ borderColor: "var(--ph-border)" }}
                  >
                    <h2
                      className="text-lg sm:text-xl font-extrabold flex items-center gap-2"
                      style={{ color: "var(--ph-title)" }}
                    >
                      <ImagePlus
                        className="w-5 h-5"
                        style={{ color: "var(--ph-pomegranate)" }}
                      />
                      {approvedSubmission
                        ? "وضعیت شرکت در قرعه‌کشی"
                        : pendingSubmission
                        ? "در انتظار بررسی"
                        : "ارسال عکس جدید"}
                    </h2>
                    <span
                      className="text-xs font-medium"
                      style={{ color: "var(--ph-meta)" }}
                    >
                      عکاس: <strong style={{ color: "var(--ph-title)" }}>{user.displayName}</strong>
                    </span>
                  </div>

                  {!isActive ? (
                    <div
                      className="rounded-2xl border p-6 text-center text-sm"
                      style={{
                        backgroundColor: "var(--ph-card)",
                        borderColor: "var(--ph-border)",
                        color: "var(--ph-subtitle)",
                      }}
                    >
                      مهلت ارسال عکس جدید در این دوره به پایان رسیده است.
                    </div>
                  ) : approvedSubmission ? (
                    /* حالت تأییدشده: فرم بسته است و پیام انتظار تا روز قرعه‌کشی نمایش داده می‌شود */
                    <div
                      className="rounded-2xl border p-6 sm:p-7 text-center space-y-5"
                      style={{
                        backgroundColor: "var(--ph-card)",
                        borderColor: "var(--ph-border-strong)",
                      }}
                    >
                      <div
                        className="mx-auto w-14 h-14 rounded-2xl flex items-center justify-center"
                        style={{
                          backgroundColor: "var(--ph-ok-bg)",
                          color: "var(--ph-ok-text)",
                        }}
                      >
                        <CheckCircle2 className="w-8 h-8" />
                      </div>

                      <div className="space-y-2">
                        <h3
                          className="text-lg sm:text-xl font-extrabold"
                          style={{ color: "var(--ph-title)" }}
                        >
                          عکس یلدایی تو تأیید و در گالری منتشر شد!
                        </h3>
                        <p
                          className="text-sm leading-8 max-w-md mx-auto"
                          style={{ color: "var(--ph-subtitle)" }}
                        >
                          نام تو با موفقیت وارد فهرست نهایی قرعه‌کشی یلدای وُنار شده است و دیگر نیازی به ارسال عکس جدید نیست. فقط کافی است تا{" "}
                          <strong style={{ color: "var(--ph-title)" }}>روز قرعه‌کشی</strong>{" "}
                          منتظر بمانی؛ اگر برنده شوی، خبر خوشش را از طریق ایمیل به تو اطلاع می‌دهیم.
                        </p>
                      </div>

                      <div
                        className="mx-auto max-w-xs rounded-2xl overflow-hidden border"
                        style={{ borderColor: "var(--ph-border)" }}
                      >
                        <img
                          src={approvedSubmission.imageUrl}
                          alt={approvedSubmission.title || "عکس تأییدشده شما"}
                          className="w-full h-44 object-cover"
                        />
                        {approvedSubmission.title && (
                          <p
                            className="py-2.5 px-3 text-xs font-bold truncate"
                            style={{ color: "var(--ph-title)" }}
                          >
                            {approvedSubmission.title}
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => setActiveTab("gallery")}
                        className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-l from-[#7C2233] to-[#5E1624] text-[#FFF8EC] text-sm font-bold shadow-md cursor-pointer"
                      >
                        <Images className="w-4 h-4" />
                        <span>مشاهده عکس در گالری</span>
                      </button>
                    </div>
                  ) : pendingSubmission ? (
                    /* حالت در صف بررسی: فرم بسته است تا نتیجه بررسی مشخص شود */
                    <div
                      className="rounded-2xl border p-6 sm:p-7 text-center space-y-4"
                      style={{
                        backgroundColor: "var(--ph-card)",
                        borderColor: "var(--ph-border-strong)",
                      }}
                    >
                      <div
                        className="mx-auto w-14 h-14 rounded-2xl flex items-center justify-center"
                        style={{
                          backgroundColor: "var(--ph-wait-bg)",
                          color: "var(--ph-wait-text)",
                        }}
                      >
                        <Clock className="w-8 h-8" />
                      </div>
                      <div className="space-y-2">
                        <h3
                          className="text-lg font-extrabold"
                          style={{ color: "var(--ph-title)" }}
                        >
                          عکست ثبت شده و در صف بررسی است
                        </h3>
                        <p
                          className="text-sm leading-8 max-w-md mx-auto"
                          style={{ color: "var(--ph-subtitle)" }}
                        >
                          به‌محض تأیید، عکست در گالری عمومی منتشر می‌شود و وارد قرعه‌کشی می‌شوی. اگر به هر دلیلی تأیید نشود، همین‌جا امکان ارسال عکس جدید برایت باز خواهد شد.
                        </p>
                      </div>
                    </div>
                  ) : (
                    /* حالت عادی یا پس از رد شدن عکس قبلی: فرم ارسال باز است */
                    <form onSubmit={handleUpload} className="space-y-5">
                      {lastRejectedSubmission && (
                        <div
                          className="rounded-2xl px-4 py-3.5 text-xs sm:text-sm leading-7 border space-y-1"
                          style={{
                            backgroundColor: "var(--ph-err-bg)",
                            color: "var(--ph-err-text)",
                            borderColor: "var(--ph-err-text)",
                          }}
                        >
                          <p className="font-bold">
                            عکس قبلی تو تأیید نشد، اما می‌توانی همین حالا یک عکس یلدایی جدید ارسال کنی.
                          </p>
                          {lastRejectedSubmission.rejectionReason && (
                            <p>
                              دلیل عدم تأیید: {lastRejectedSubmission.rejectionReason}
                            </p>
                          )}
                        </div>
                      )}

                      {msg && (
                        <div
                          className="rounded-2xl px-4 py-3.5 text-sm font-medium border"
                          style={
                            msg.type === "ok"
                              ? {
                                  backgroundColor: "var(--ph-ok-bg)",
                                  color: "var(--ph-ok-text)",
                                  borderColor: "var(--ph-ok-text)",
                                }
                              : {
                                  backgroundColor: "var(--ph-err-bg)",
                                  color: "var(--ph-err-text)",
                                  borderColor: "var(--ph-err-text)",
                                }
                          }
                        >
                          {msg.text}
                        </div>
                      )}

                      {/* ناحیه Drag & Drop انتخاب تصویر */}
                      <div>
                        <label
                          className="block text-xs font-bold mb-2"
                          style={{ color: "var(--ph-title)" }}
                        >
                          تصویر یلدایی (JPG، PNG یا WebP — حداکثر ۵ مگابایت)
                        </label>

                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={onFileChange}
                          className="hidden"
                        />

                        {!previewUrl ? (
                          <div
                            onClick={() => fileInputRef.current?.click()}
                            onDragOver={(e) => {
                              e.preventDefault();
                              setIsDragging(true);
                            }}
                            onDragLeave={() => setIsDragging(false)}
                            onDrop={onDrop}
                            className="rounded-2xl border-2 border-dashed p-8 text-center transition-all cursor-pointer"
                            style={{
                              backgroundColor: isDragging
                                ? "var(--ph-accent-soft)"
                                : "var(--ph-card)",
                              borderColor: isDragging
                                ? "#D5AD68"
                                : "var(--ph-border-strong)",
                            }}
                          >
                            <div
                              className="mx-auto w-12 h-12 rounded-2xl flex items-center justify-center mb-3"
                              style={{
                                backgroundColor: "var(--ph-accent-soft)",
                                color: "var(--ph-pomegranate)",
                              }}
                            >
                              <Upload className="w-6 h-6" />
                            </div>
                            <p
                              className="text-sm font-bold"
                              style={{ color: "var(--ph-title)" }}
                            >
                              عکس را اینجا بکش و رها کن یا برای انتخاب کلیک کن
                            </p>
                            <p
                              className="text-xs mt-1.5"
                              style={{ color: "var(--ph-meta)" }}
                            >
                              بهترین کیفیت با کادر افقی یا مربعی
                            </p>
                          </div>
                        ) : (
                          <div
                            className="relative rounded-2xl border overflow-hidden"
                            style={{
                              backgroundColor: "var(--ph-surface-alt)",
                              borderColor: "var(--ph-border-strong)",
                            }}
                          >
                            <img
                              src={previewUrl}
                              alt="پیش‌نمایش عکس"
                              className="w-full max-h-72 object-contain mx-auto"
                            />
                            <div
                              className="p-3 flex items-center justify-between gap-3 border-t"
                              style={{ borderColor: "var(--ph-border)" }}
                            >
                              <span
                                className="text-xs truncate"
                                style={{ color: "var(--ph-meta)" }}
                              >
                                {file?.name}
                              </span>
                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => fileInputRef.current?.click()}
                                  className="px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer"
                                  style={{
                                    backgroundColor: "var(--ph-card)",
                                    borderColor: "var(--ph-border)",
                                    color: "var(--ph-title)",
                                  }}
                                >
                                  تغییر عکس
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    applySelectedFile(null);
                                    if (fileInputRef.current)
                                      fileInputRef.current.value = "";
                                  }}
                                  className="p-1.5 rounded-lg cursor-pointer"
                                  style={{
                                    backgroundColor: "var(--ph-err-bg)",
                                    color: "var(--ph-err-text)",
                                  }}
                                  aria-label="حذف عکس"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* عنوان عکس */}
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label
                            className="text-xs font-bold"
                            style={{ color: "var(--ph-title)" }}
                          >
                            عنوان عکس (اختیاری)
                          </label>
                          <span
                            className="text-[11px]"
                            style={{ color: "var(--ph-meta)" }}
                          >
                            {toPersianDigits(title.length)} / ۸۰
                          </span>
                        </div>
                        <input
                          type="text"
                          maxLength={80}
                          value={title}
                          onChange={(e) => setTitle(e.target.value)}
                          placeholder="مثلاً: سفره شب چله خانه مادربزرگ"
                          className="ph-input w-full rounded-xl px-4 py-3 text-sm"
                        />
                      </div>

                      {/* توضیح کوتاه */}
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label
                            className="text-xs font-bold"
                            style={{ color: "var(--ph-title)" }}
                          >
                            خاطره یا توضیح کوتاه (اختیاری)
                          </label>
                          <span
                            className="text-[11px]"
                            style={{ color: "var(--ph-meta)" }}
                          >
                            {toPersianDigits(caption.length)} / ۳۰۰
                          </span>
                        </div>
                        <textarea
                          rows={3}
                          maxLength={300}
                          value={caption}
                          onChange={(e) => setCaption(e.target.value)}
                          placeholder="از حال‌وهوای این لحظه یلدایی بنویس..."
                          className="ph-input w-full rounded-xl px-4 py-3 text-sm resize-none"
                        />
                      </div>

                      {/* تیک رضایت */}
                      <label
                        className="flex items-start gap-3 rounded-2xl border p-3.5 text-xs cursor-pointer"
                        style={{
                          backgroundColor: "var(--ph-card)",
                          borderColor: "var(--ph-border)",
                          color: "var(--ph-ink)",
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={consent}
                          onChange={(e) => setConsent(e.target.checked)}
                          required
                          className="mt-1 h-4 w-4 accent-[#641E2B] shrink-0"
                        />
                        <span className="leading-6">
                          قوانین را خوانده‌ام و رضایت دارم این عکس پس از تأیید در گالری عمومی وُنار نمایش داده شود.
                        </span>
                      </label>

                      <button
                        type="submit"
                        disabled={uploading || !file}
                        className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-l from-[#7C2233] to-[#5E1624] hover:from-[#8D283B] hover:to-[#6E1A2A] text-[#FFF8EC] font-bold text-sm shadow-md transition-all active:scale-[0.99] disabled:opacity-50 cursor-pointer"
                      >
                        <Upload className="w-4 h-4" />
                        <span>
                          {uploading ? "در حال ارسال تصویر..." : "ثبت و ارسال عکس یلدایی"}
                        </span>
                      </button>
                    </form>
                  )}
                </div>

                {/* ستون چپ: آلبوم ارسال‌های من (۵ ستون) */}
                <aside
                  className="lg:col-span-5 rounded-[26px] border p-6"
                  style={{
                    backgroundColor: "var(--ph-surface)",
                    borderColor: "var(--ph-border)",
                    boxShadow: "var(--ph-shadow)",
                  }}
                >
                  <div
                    className="flex items-center justify-between pb-4 mb-4 border-b"
                    style={{ borderColor: "var(--ph-border)" }}
                  >
                    <h2
                      className="text-base sm:text-lg font-extrabold"
                      style={{ color: "var(--ph-title)" }}
                    >
                      ارسال‌های من
                    </h2>
                    <span
                      className="px-2.5 py-0.5 rounded-full text-xs font-bold"
                      style={{
                        backgroundColor: "var(--ph-accent-soft)",
                        color: "var(--ph-title)",
                      }}
                    >
                      {toPersianDigits(mySubmissions.length)} مورد
                    </span>
                  </div>

                  {mySubmissions.length === 0 ? (
                    <div
                      className="rounded-2xl border border-dashed p-8 text-center space-y-2"
                      style={{
                        borderColor: "var(--ph-border-strong)",
                        color: "var(--ph-meta)",
                      }}
                    >
                      <Camera className="w-7 h-7 mx-auto opacity-60" />
                      <p className="text-sm font-medium">
                        هنوز عکسی ارسال نکرده‌ای
                      </p>
                      <p className="text-xs leading-6">
                        بعد از ارسال، وضعیت بررسی و تأیید عکس‌هایت اینجا نمایش داده می‌شود.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3.5 max-h-[520px] overflow-y-auto pl-1">
                      {mySubmissions.map((s) => (
                        <div
                          key={s.id}
                          className="rounded-2xl border p-3 flex items-center gap-3.5"
                          style={{
                            backgroundColor: "var(--ph-card)",
                            borderColor: "var(--ph-border)",
                          }}
                        >
                          <img
                            src={s.imageUrl}
                            alt={s.title || "عکس شما"}
                            className="h-20 w-20 rounded-xl object-cover shrink-0 border"
                            style={{ borderColor: "var(--ph-border)" }}
                          />
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <p
                              className="font-bold text-sm truncate"
                              style={{ color: "var(--ph-title)" }}
                            >
                              {s.title || "بدون عنوان"}
                            </p>
                            <div>{statusBadge(s.status)}</div>
                            {s.rejectionReason && (
                              <p
                                className="text-[11px] leading-5"
                                style={{ color: "var(--ph-err-text)" }}
                              >
                                دلیل رد: {s.rejectionReason}
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </aside>
              </div>
            )}
          </section>
        )}
      </div>

      {/* ================= Lightbox مدرن تمام‌صفحه ================= */}
      {activeLightboxItem && lightboxIndex !== null && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setLightboxIndex(null)}
        >
          <div
            className="rounded-3xl border max-w-4xl w-full overflow-hidden shadow-2xl relative"
            style={{
              backgroundColor: "var(--ph-surface)",
              borderColor: "var(--ph-border-strong)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="flex items-center justify-between px-5 py-3.5 border-b"
              style={{ borderColor: "var(--ph-border)" }}
            >
              <div className="min-w-0">
                <h3
                  className="font-extrabold text-base truncate"
                  style={{ color: "var(--ph-title)" }}
                >
                  {activeLightboxItem.title || "خاطره یلدایی"}
                </h3>
                <p
                  className="text-xs mt-0.5"
                  style={{ color: "var(--ph-meta)" }}
                >
                  ارسال توسط {activeLightboxItem.authorName} • قاب{" "}
                  {toPersianDigits(lightboxIndex + 1)} از{" "}
                  {toPersianDigits(filteredGallery.length)}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setLightboxIndex(null)}
                aria-label="بستن"
                className="rounded-xl p-2 transition-colors cursor-pointer"
                style={{
                  backgroundColor: "var(--ph-accent-soft)",
                  color: "var(--ph-title)",
                }}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="relative bg-black/90 flex items-center justify-center min-h-[300px] max-h-[68vh]">
              <img
                src={activeLightboxItem.imageUrl}
                alt={activeLightboxItem.title || "عکس یلدایی"}
                className="max-h-[68vh] w-auto object-contain"
              />

              {filteredGallery.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="عکس قبلی"
                    onClick={() =>
                      setLightboxIndex(
                        (lightboxIndex - 1 + filteredGallery.length) %
                          filteredGallery.length
                      )
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/55 hover:bg-black/80 text-white flex items-center justify-center transition cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    aria-label="عکس بعدی"
                    onClick={() =>
                      setLightboxIndex(
                        (lightboxIndex + 1) % filteredGallery.length
                      )
                    }
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/55 hover:bg-black/80 text-white flex items-center justify-center transition cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            {activeLightboxItem.caption && (
              <div
                className="px-6 py-4 border-t"
                style={{ borderColor: "var(--ph-border)" }}
              >
                <p
                  className="text-sm leading-8"
                  style={{ color: "var(--ph-ink)" }}
                >
                  {activeLightboxItem.caption}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </main>
  );
}