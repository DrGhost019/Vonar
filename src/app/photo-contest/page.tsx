"use client";

import { useEffect, useState } from "react";
import { Camera, Upload, CheckCircle2, Clock, XCircle, X, Trophy, ShieldAlert } from "lucide-react";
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

export default function PhotoContestPage() {
  const [user, setUser] = useState<{ userId: string; displayName: string } | null>(null);
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [mySubmissions, setMySubmissions] = useState<MySubmission[]>([]);
  const [rules, setRules] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [winner, setWinner] = useState<{ user: { displayName: string }; submission: { title: string | null; imageUrl: string } } | null>(null);
  const [lightbox, setLightbox] = useState<GalleryItem | null>(null);

  // Upload form
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [caption, setCaption] = useState("");
  const [consent, setConsent] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  async function loadAll() {
    const [meRes, photosRes] = await Promise.all([fetch("/api/auth/me"), fetch("/api/photos")]);
    const meData = await meRes.json();
    const photosData = await photosRes.json();
    setUser(meData.user);
    setGallery(photosData.gallery || []);
    setMySubmissions(photosData.mySubmissions || []);
    setRules(photosData.contest?.rules || "");
    setIsActive(photosData.contest?.isActive ?? true);
    setWinner(photosData.contest?.winner || null);
  }

  useEffect(() => {
    loadAll();
  }, []);

  function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = e.target.files?.[0] || null;
    setFile(selected);
    if (selected) {
      setPreviewUrl(URL.createObjectURL(selected));
    } else {
      setPreviewUrl(null);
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
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "خطا در ارسال عکس");
      setMsg({ type: "ok", text: data.message });
      setFile(null);
      setPreviewUrl(null);
      setTitle("");
      setCaption("");
      setConsent(false);
      await loadAll();
    } catch (err: unknown) {
      setMsg({ type: "err", text: err instanceof Error ? err.message : "خطا در آپلود" });
    } finally {
      setUploading(false);
    }
  }

  const statusBadge = (status: MySubmission["status"]) => {
    if (status === "APPROVED") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 text-emerald-700 px-3 py-1 text-xs font-semibold">
          <CheckCircle2 className="h-3.5 w-3.5" /> تأییدشده (واجد شرایط قرعه‌کشی)
        </span>
      );
    }
    if (status === "REJECTED") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-red-50 text-red-700 px-3 py-1 text-xs font-semibold">
          <XCircle className="h-3.5 w-3.5" /> ردشده
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 text-amber-700 px-3 py-1 text-xs font-semibold">
        <Clock className="h-3.5 w-3.5" /> در انتظار تأیید مدیر
      </span>
    );
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-10">
      <div className="text-center max-w-2xl mx-auto">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-vonar-crimson/10 px-3.5 py-1 text-xs font-semibold text-vonar-crimson">
          <Camera className="h-3.5 w-3.5" /> یک برنده از طریق قرعه‌کشی
        </span>
        <h1 className="mt-3 text-3xl font-extrabold text-vonar-crimson">مسابقه عکس یلدایی</h1>
        <p className="mt-2 text-sm text-vonar-muted leading-7">
          عکس یلداییت رو با ما به اشتراک بذار. بعد از تأیید مدیر، عکست توی گالری عمومی وُنار
          منتشر می‌شه و وارد قرعه‌کشی جایزه اصلی می‌شی.
        </p>
      </div>

      {winner && (
        <div className="card-vonar p-6 bg-gradient-to-l from-amber-50 to-white border-vonar-gold flex flex-col sm:flex-row items-center gap-5">
          <Trophy className="h-12 w-12 text-vonar-gold shrink-0" />
          <div>
            <span className="text-xs font-bold text-vonar-pomegranate">برنده رسمی مسابقه عکس وُنار</span>
            <h2 className="text-xl font-extrabold text-vonar-crimson mt-0.5">
              تبریک به {winner.user.displayName}!
            </h2>
            <p className="text-sm text-vonar-muted mt-1">
              برنده از طریق قرعه‌کشی شفاف میان تمام شرکت‌کنندگان واجد شرایط انتخاب شد.
            </p>
          </div>
        </div>
      )}

      {/* Rules */}
      {rules && (
        <div className="card-vonar p-5 bg-vonar-cream-deep/40 border-vonar-gold/40">
          <h2 className="text-sm font-bold text-vonar-crimson flex items-center gap-2">
            <ShieldAlert className="h-4 w-4" /> قوانین و حریم خصوصی مسابقه عکس
          </h2>
          <p className="mt-2 text-sm leading-7 text-vonar-ink">{rules}</p>
        </div>
      )}

      {/* Upload / Auth Section */}
      {!user ? (
        <OtpAuthCard
          title="ثبت‌نام و ارسال عکس یلدایی"
          subtitle="برای ارسال عکس و شرکت در قرعه‌کشی، نام و شماره موبایلت رو تأیید کن. هر شماره تلفن یک شرکت‌کننده محسوب می‌شه."
          onVerified={(u) => {
            setUser(u);
            loadAll();
          }}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 card-vonar p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-vonar-crimson">ارسال عکس جدید</h2>
              <span className="text-xs text-vonar-muted">وارد شده با نام: <strong>{user.displayName}</strong></span>
            </div>

            {!isActive ? (
              <p className="text-sm text-vonar-muted">مهلت ارسال عکس در این مسابقه به پایان رسیده است.</p>
            ) : (
              <form onSubmit={handleUpload} className="space-y-4">
                {msg && (
                  <div
                    className={`rounded-xl px-4 py-3 text-sm ${
                      msg.type === "ok"
                        ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                        : "bg-red-50 text-red-700 border border-red-200"
                    }`}
                  >
                    {msg.text}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold mb-1.5">انتخاب تصویر (JPG, PNG, WebP — حداکثر ۵ مگابایت)</label>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    required
                    onChange={onFileChange}
                    className="input-vonar"
                  />
                  {previewUrl && (
                    <div className="mt-3 rounded-2xl overflow-hidden border border-[#E9DCCB] max-h-64 flex justify-center bg-vonar-cream">
                      <img src={previewUrl} alt="پیش‌نمایش" className="max-h-64 object-contain" />
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1.5">عنوان عکس (اختیاری)</label>
                  <input
                    type="text"
                    maxLength={80}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="مثلاً: سفره شب چله خونه مادربزرگ"
                    className="input-vonar"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1.5">توضیح کوتاه (اختیاری)</label>
                  <textarea
                    rows={3}
                    maxLength={300}
                    value={caption}
                    onChange={(e) => setCaption(e.target.value)}
                    placeholder="خاطره‌ای از این لحظه بنویس..."
                    className="input-vonar"
                  />
                </div>

                <label className="flex items-start gap-2.5 text-xs text-vonar-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    required
                    className="mt-0.5 h-4 w-4 accent-vonar-crimson"
                  />
                  <span className="leading-6">
                    قوانین مسابقه را خوانده‌ام و رضایت خود را برای نمایش عمومی این عکس در گالری
                    وُنار پس از تأیید مدیر اعلام می‌کنم. می‌دانم شماره تماس من فقط برای هماهنگی
                    جایزه استفاده می‌شود و منتشر نخواهد شد.
                  </span>
                </label>

                <button type="submit" disabled={uploading} className="btn-primary w-full">
                  <Upload className="h-4 w-4" />
                  {uploading ? "در حال آپلود تصویر..." : "ارسال عکس برای بررسی"}
                </button>
              </form>
            )}
          </div>

          <div className="lg:col-span-5 card-vonar p-6">
            <h2 className="text-lg font-bold text-vonar-ink mb-4">وضعیت ارسال‌های شما</h2>
            {mySubmissions.length === 0 ? (
              <p className="text-sm text-vonar-muted">هنوز عکسی ارسال نکرده‌اید.</p>
            ) : (
              <div className="space-y-4">
                {mySubmissions.map((s) => (
                  <div key={s.id} className="rounded-xl border border-[#EFE3D3] p-3 flex gap-3">
                    <img
                      src={s.imageUrl}
                      alt={s.title || "عکس شما"}
                      className="h-20 w-20 rounded-lg object-cover shrink-0"
                    />
                    <div className="space-y-1.5 text-xs">
                      <p className="font-bold text-vonar-ink">{s.title || "بدون عنوان"}</p>
                      <div>{statusBadge(s.status)}</div>
                      {s.rejectionReason && (
                        <p className="text-red-600">دلیل رد: {s.rejectionReason}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Public Approved Gallery */}
      <div>
        <h2 className="text-2xl font-extrabold text-vonar-crimson mb-5">
          گالری عمومی عکس‌های تأییدشده ({gallery.length})
        </h2>
        {gallery.length === 0 ? (
          <div className="card-vonar p-10 text-center text-sm text-vonar-muted">
            هنوز عکسی در گالری تأیید نشده است.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {gallery.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setLightbox(item)}
                className="card-vonar overflow-hidden text-right group hover:-translate-y-0.5"
              >
                <div className="aspect-[4/3] overflow-hidden bg-vonar-cream">
                  <img
                    src={item.imageUrl}
                    alt={item.title || "عکس یلدایی"}
                    className="h-full w-full object-cover group-hover:scale-105 transition duration-300"
                  />
                </div>
                <div className="p-4">
                  <p className="font-bold text-sm text-vonar-ink truncate">
                    {item.title || "خاطره یلدایی"}
                  </p>
                  {item.caption && (
                    <p className="mt-1 text-xs text-vonar-muted line-clamp-2">{item.caption}</p>
                  )}
                  <p className="mt-2 text-[11px] font-medium text-vonar-pomegranate">
                    ارسال توسط {item.authorName}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Lightbox Modal */}
      {lightbox && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          onClick={() => setLightbox(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-3xl w-full overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3 border-b border-[#EFE3D3]">
              <div>
                <h3 className="font-bold text-vonar-ink">{lightbox.title || "خاطره یلدایی"}</h3>
                <p className="text-xs text-vonar-muted">ارسال توسط {lightbox.authorName}</p>
              </div>
              <button
                type="button"
                onClick={() => setLightbox(null)}
                className="rounded-xl p-1.5 hover:bg-vonar-cream"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="bg-black/5 flex justify-center max-h-[70vh]">
              <img
                src={lightbox.imageUrl}
                alt={lightbox.title || "عکس"}
                className="max-h-[70vh] object-contain"
              />
            </div>
            {lightbox.caption && (
              <p className="p-5 text-sm leading-7 text-vonar-ink">{lightbox.caption}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
