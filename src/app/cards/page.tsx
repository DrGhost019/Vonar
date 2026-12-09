"use client";

import { useEffect, useState } from "react";
import { Download, Share2, Check, Sparkles, RotateCcw, Mail, Lock } from "lucide-react";

interface CardItem {
  id: string;
  title: string;
  subtitle: string;
  message: string;
  themeColor: string;
  accentColor: string;
  badgeText: string;
}

function WholePomegranateIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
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

function drawPomegranateIcon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 24, size / 24);
  ctx.fillStyle = color;

  // Crown
  ctx.globalAlpha = 0.92;
  ctx.beginPath();
  ctx.moveTo(9.2, 5.4);
  ctx.lineTo(8.6, 2.8);
  ctx.lineTo(10.7, 4);
  ctx.lineTo(12, 2.2);
  ctx.lineTo(13.3, 4);
  ctx.lineTo(15.4, 2.8);
  ctx.lineTo(14.8, 5.4);
  ctx.closePath();
  ctx.fill();

  // Body
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.moveTo(12, 5);
  ctx.bezierCurveTo(7.6, 5, 4.3, 8.3, 4.3, 12.8);
  ctx.bezierCurveTo(4.3, 17.6, 7.9, 21.2, 12, 21.2);
  ctx.bezierCurveTo(16.1, 21.2, 19.7, 17.6, 19.7, 12.8);
  ctx.bezierCurveTo(19.7, 8.3, 16.4, 5, 12, 5);
  ctx.closePath();
  ctx.fill();

  // Highlight
  ctx.strokeStyle = "rgba(255, 255, 255, 0.38)";
  ctx.lineWidth = 1.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(8.5, 9.2);
  ctx.bezierCurveTo(7.4, 10.4, 7, 12.1, 7.2, 13.7);
  ctx.stroke();

  ctx.restore();
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export default function CardsPage() {
  const [cards, setCards] = useState<CardItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [senderName, setSenderName] = useState("");
  const [receiverName, setReceiverName] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [loginHintCardId, setLoginHintCardId] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/content?type=cards", { cache: "no-store" })
      .then((r) => (r.ok ? r.json().catch(() => ({})) : {}))
      .then((d: { cards?: CardItem[] }) => setCards(d.cards || []))
      .finally(() => setLoading(false));

    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json().catch(() => ({})) : {}))
      .then((d: { user?: unknown }) => setIsAuthenticated(Boolean(d?.user)))
      .catch(() => setIsAuthenticated(false))
      .finally(() => setAuthChecked(true));
  }, []);

  async function downloadCardPng(card: CardItem) {
    if (!isAuthenticated) {
      setLoginHintCardId(card.id);
      setTimeout(() => {
        setLoginHintCardId((prev) => (prev === card.id ? null : prev));
      }, 2600);
      return;
    }
    if (downloadingId) return;
    setDownloadingId(card.id);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 1080;
      canvas.height = 1080;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const baseColor = card.themeColor || "#641E2B";
      const accent = card.accentColor || "#D5AD68";

      ctx.fillStyle = baseColor;
      ctx.fillRect(0, 0, 1080, 1080);

      const topGlow = ctx.createRadialGradient(540, 260, 30, 540, 340, 680);
      topGlow.addColorStop(0, "rgba(255, 255, 255, 0.14)");
      topGlow.addColorStop(0.55, "rgba(255, 255, 255, 0.03)");
      topGlow.addColorStop(1, "rgba(0, 0, 0, 0.28)");
      ctx.fillStyle = topGlow;
      ctx.fillRect(0, 0, 1080, 1080);

      ctx.strokeStyle = `${accent}55`;
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, 44, 44, 992, 992, 42);
      ctx.stroke();

      ctx.strokeStyle = `${accent}AA`;
      ctx.lineWidth = 3;
      drawRoundedRect(ctx, 64, 64, 952, 952, 32);
      ctx.stroke();

      ctx.fillStyle = "rgba(255, 255, 255, 0.035)";
      drawRoundedRect(ctx, 64, 64, 952, 952, 32);
      ctx.fill();

      // Top-left: Vonar logo
      const logoImg = await loadImage("/vonar-logo.png");
      if (logoImg) {
        const targetH = 68;
        const targetW = (logoImg.width / logoImg.height) * targetH;
        ctx.save();
        ctx.shadowColor = "rgba(0, 0, 0, 0.35)";
        ctx.shadowBlur = 14;
        ctx.drawImage(logoImg, 112, 106, targetW, targetH);
        ctx.restore();
      }

      // Top-right: Pure golden pomegranate icon (no box/halo)
      drawPomegranateIcon(ctx, 918, 116, 46, "#D5AD68");

      ctx.textAlign = "center";
      ctx.direction = "rtl";

      if (receiverName.trim()) {
        const recText = `تقدیم به ${receiverName.trim()} عزیز`;
        ctx.font = '600 30px "IRAN Rounded", Tahoma, sans-serif';
        const recW = Math.min(680, ctx.measureText(recText).width + 76);
        ctx.fillStyle = `${accent}22`;
        drawRoundedRect(ctx, 540 - recW / 2, 268, recW, 58, 29);
        ctx.fill();
        ctx.strokeStyle = `${accent}77`;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = "#FFF8EC";
        ctx.fillText(recText, 540, 307);
      }

      ctx.fillStyle = "#FFFFFF";
      ctx.font = '800 58px "IRAN Rounded", Tahoma, sans-serif';
      ctx.fillText(card.title, 540, receiverName.trim() ? 420 : 380);

      const barGrad = ctx.createLinearGradient(420, 0, 660, 0);
      barGrad.addColorStop(0, "transparent");
      barGrad.addColorStop(0.5, accent);
      barGrad.addColorStop(1, "transparent");
      ctx.fillStyle = barGrad;
      ctx.fillRect(420, receiverName.trim() ? 454 : 416, 240, 4);

      ctx.fillStyle = "rgba(255, 248, 236, 0.94)";
      ctx.font = '400 34px "IRAN Rounded", Tahoma, sans-serif';
      const words = card.message.split(" ");
      let line = "";
      let y = receiverName.trim() ? 545 : 515;
      for (const w of words) {
        const test = line ? `${line} ${w}` : w;
        if (ctx.measureText(test).width > 790) {
          ctx.fillText(line, 540, y);
          line = w;
          y += 62;
        } else {
          line = test;
        }
      }
      if (line) ctx.fillText(line, 540, y);

      const footGrad = ctx.createLinearGradient(160, 0, 920, 0);
      footGrad.addColorStop(0, "transparent");
      footGrad.addColorStop(0.5, `${accent}88`);
      footGrad.addColorStop(1, "transparent");
      ctx.fillStyle = footGrad;
      ctx.fillRect(160, 845, 760, 2);

      if (senderName.trim()) {
        ctx.fillStyle = accent;
        ctx.font = '700 32px "IRAN Rounded", Tahoma, sans-serif';
        ctx.fillText(`با مهر، ${senderName.trim()}`, 540, 905);
      }

      ctx.fillStyle = "rgba(255, 248, 236, 0.72)";
      ctx.font = '500 24px "IRAN Rounded", Tahoma, sans-serif';
      ctx.fillText("وُنار • یلدای ۱۴۰۵", 540, senderName.trim() ? 958 : 925);

      const link = document.createElement("a");
      link.download = `vonar-yalda-card-${card.id.slice(0, 6)}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    } finally {
      setDownloadingId(null);
    }
  }

  async function shareCard(card: CardItem) {
    const text = `${receiverName.trim() ? `تقدیم به ${receiverName.trim()} عزیز:\n` : ""}${card.title}\n${card.message}${senderName.trim() ? `\n— با مهر، ${senderName.trim()}` : ""}\n\nساخته‌شده در وُنار`;
    if (navigator.share) {
      try {
        await navigator.share({ title: card.title, text });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(card.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <main className="cards-theme min-h-[calc(100vh-5rem)] py-8 sm:py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      <style>{`
        .cards-theme {
          --cd-glow: rgba(213, 173, 104, 0.24);
          --cd-badge-bg: rgba(255, 253, 249, 0.94);
          --cd-badge-border: rgba(213, 173, 104, 0.5);
          --cd-badge-text: #641E2B;
          --cd-pomegranate: #A83246;
          --cd-title: #641E2B;
          --cd-subtitle: #5E4A43;
          --cd-meta: #8A6B52;
          --cd-surface: #FFFBF3;
          --cd-surface-alt: #FAF2E3;
          --cd-card: #FFFFFF;
          --cd-border: rgba(213, 173, 104, 0.36);
          --cd-border-strong: rgba(213, 173, 104, 0.58);
          --cd-ink: #3A1E24;
          --cd-input-bg: #FFFDF9;
          --cd-input-border: rgba(213, 173, 104, 0.45);
          --cd-shadow: 0 18px 45px -18px rgba(74, 20, 30, 0.16);
          --cd-green-text: #27533F;
        }

        html.dark .cards-theme {
          --cd-glow: rgba(213, 173, 104, 0.14);
          --cd-badge-bg: rgba(36, 19, 25, 0.92);
          --cd-badge-border: rgba(213, 173, 104, 0.35);
          --cd-badge-text: #F2CC8B;
          --cd-pomegranate: #E56B7F;
          --cd-title: #F8E7D2;
          --cd-subtitle: #CBB8AE;
          --cd-meta: #C5A47A;
          --cd-surface: #1C1116;
          --cd-surface-alt: #160D11;
          --cd-card: #24141A;
          --cd-border: rgba(213, 173, 104, 0.22);
          --cd-border-strong: rgba(213, 173, 104, 0.42);
          --cd-ink: #F5E8DC;
          --cd-input-bg: #170D11;
          --cd-input-border: rgba(213, 173, 104, 0.28);
          --cd-shadow: 0 22px 55px -18px rgba(0, 0, 0, 0.65);
          --cd-green-text: #69C49D;
        }

        .cards-theme .cd-input {
          background-color: var(--cd-input-bg);
          border: 1px solid var(--cd-input-border);
          color: var(--cd-ink);
        }
        .cards-theme .cd-input::placeholder {
          color: var(--cd-meta);
          opacity: 0.72;
        }
        .cards-theme .cd-input:focus {
          outline: none;
          border-color: #D5AD68;
          box-shadow: 0 0 0 3px rgba(213, 173, 104, 0.2);
        }
      `}</style>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[420px]"
        style={{
          background:
            "radial-gradient(ellipse 65% 55% at 50% 10%, var(--cd-glow), transparent 72%)",
        }}
      />

      <div className="max-w-6xl mx-auto relative z-10 space-y-8">
        <header className="text-center max-w-2xl mx-auto space-y-3">
          <div
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border text-xs sm:text-sm font-medium shadow-sm"
            style={{
              backgroundColor: "var(--cd-badge-bg)",
              borderColor: "var(--cd-badge-border)",
              color: "var(--cd-badge-text)",
            }}
          >
            <WholePomegranateIcon className="w-4 h-4" />
            <span>پیام‌های گرم یلدایی • یادگاریِ وُنار</span>
          </div>

          <h1
            className="text-3xl sm:text-4xl lg:text-[2.6rem] font-extrabold tracking-tight"
            style={{ color: "var(--cd-title)" }}
          >
            کارت تبریک یلدایی
          </h1>
          <p
            className="text-sm sm:text-base leading-relaxed"
            style={{ color: "var(--cd-subtitle)" }}
          >
            نام خودت و عزیزانت را روی کارت بنویس، طرح دلخواهت را انتخاب کن و با کیفیت بالا دانلود یا به‌راحتی به اشتراک بگذار.
          </p>
        </header>

        <div
          className="rounded-2xl border p-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
          style={{
            backgroundColor: "var(--cd-surface)",
            borderColor: "var(--cd-border)",
            boxShadow: "var(--cd-shadow)",
          }}
        >
          <div
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold shrink-0"
            style={{
              backgroundColor: "var(--cd-card)",
              border: "1px solid var(--cd-border)",
              color: "var(--cd-badge-text)",
            }}
          >
            <Sparkles className="w-3.5 h-3.5" style={{ color: "var(--cd-pomegranate)" }} />
            <span>شخصی‌سازی متن کارت‌ها</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1">
            <input
              type="text"
              value={receiverName}
              onChange={(e) => setReceiverName(e.target.value)}
              placeholder="نام گیرنده (اختیاری — مثلاً: مامان و بابا)"
              className="cd-input w-full rounded-xl py-2.5 px-4 text-xs sm:text-sm"
            />
            <input
              type="text"
              value={senderName}
              onChange={(e) => setSenderName(e.target.value)}
              placeholder="نام فرستنده (اختیاری — مثلاً: رضا)"
              className="cd-input w-full rounded-xl py-2.5 px-4 text-xs sm:text-sm"
            />
          </div>

          {(receiverName.trim() || senderName.trim()) && (
            <button
              type="button"
              onClick={() => {
                setReceiverName("");
                setSenderName("");
              }}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0"
              style={{
                backgroundColor: "var(--cd-card)",
                color: "var(--cd-pomegranate)",
                border: "1px solid var(--cd-border)",
              }}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>پاک کردن</span>
            </button>
          )}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="rounded-3xl border p-6 space-y-4 animate-pulse"
                style={{
                  backgroundColor: "var(--cd-surface)",
                  borderColor: "var(--cd-border)",
                }}
              >
                <div
                  className="h-5 w-1/3 rounded-full"
                  style={{ backgroundColor: "var(--cd-surface-alt)" }}
                />
                <div
                  className="h-64 w-full rounded-2xl"
                  style={{ backgroundColor: "var(--cd-surface-alt)" }}
                />
                <div
                  className="h-9 w-full rounded-xl"
                  style={{ backgroundColor: "var(--cd-surface-alt)" }}
                />
              </div>
            ))}
          </div>
        ) : cards.length === 0 ? (
          <div
            className="rounded-3xl border p-12 text-center space-y-3"
            style={{
              backgroundColor: "var(--cd-surface)",
              borderColor: "var(--cd-border)",
            }}
          >
            <Mail
              className="w-8 h-8 mx-auto"
              style={{ color: "var(--cd-pomegranate)" }}
            />
            <p
              className="text-base font-bold"
              style={{ color: "var(--cd-title)" }}
            >
              هنوز کارت تبریکی ثبت نشده است
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
            {cards.map((card) => (
              <article
                key={card.id}
                className="rounded-3xl border p-5 sm:p-6 flex flex-col justify-between gap-4 transition-all duration-300 hover:-translate-y-1"
                style={{
                  backgroundColor: "var(--cd-surface)",
                  borderColor: "var(--cd-border-strong)",
                  boxShadow: "var(--cd-shadow)",
                }}
              >
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] font-bold"
                      style={{
                        backgroundColor: "var(--cd-card)",
                        borderColor: "var(--cd-border)",
                        color: "var(--cd-pomegranate)",
                      }}
                    >
                      <Sparkles className="w-3 h-3" />
                      یلدای ۱۴۰۵ • وُنار
                    </span>
                  </div>

                  {/* پیش‌نمایش مدرن کارت */}
                  <div
                    className="relative overflow-hidden rounded-2xl p-4 sm:p-5 text-white min-h-[290px] flex flex-col justify-between shadow-lg"
                    style={{
                      backgroundColor: card.themeColor,
                      backgroundImage: `radial-gradient(circle at 50% 20%, rgba(255,255,255,0.14) 0%, rgba(0,0,0,0.22) 100%)`,
                      border: `1px solid ${card.accentColor}44`,
                    }}
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-16 -left-16 w-44 h-44 rounded-full blur-2xl opacity-25"
                      style={{ backgroundColor: card.accentColor }}
                    />

                    <div
                      className="relative rounded-xl p-4 h-full flex flex-col justify-between backdrop-blur-[2px]"
                      style={{
                        backgroundColor: "rgba(255, 255, 255, 0.04)",
                        border: `1px solid ${card.accentColor}66`,
                      }}
                    >
                      {/* نوار بالایی داخل کارت: آیکون انار طلایی + لوگوی وُنار */}
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center justify-center text-[#D5AD68]">
                          <WholePomegranateIcon className="w-5 h-5" />
                        </span>

                        <img
                          src="/vonar-logo.png"
                          alt="وُنار"
                          className="h-6 w-auto object-contain drop-shadow"
                        />
                      </div>

                      <div className="my-5 space-y-2.5 text-center">
                        {receiverName.trim() && (
                          <span
                            className="inline-block px-3 py-1 rounded-full text-[11px] font-semibold text-[#FFF8EC]"
                            style={{
                              backgroundColor: `${card.accentColor}26`,
                              border: `1px solid ${card.accentColor}55`,
                            }}
                          >
                            تقدیم به {receiverName.trim()} عزیز
                          </span>
                        )}

                        <h2 className="text-xl font-black leading-snug text-white drop-shadow-sm">
                          {card.title}
                        </h2>

                        <div
                          className="w-14 h-[2px] mx-auto rounded-full"
                          style={{
                            background: `linear-gradient(90deg, transparent, ${card.accentColor}, transparent)`,
                          }}
                        />

                        <p className="text-xs leading-6 text-white/90 pt-0.5">
                          {card.message}
                        </p>
                      </div>

                      <div className="space-y-2 text-center">
                        <div
                          className="h-px w-full"
                          style={{
                            background: `linear-gradient(90deg, transparent, ${card.accentColor}66, transparent)`,
                          }}
                        />
                        <div className="flex flex-col items-center gap-0.5 text-[11px]">
                          {senderName.trim() && (
                            <span className="font-bold" style={{ color: card.accentColor }}>
                              با مهر، {senderName.trim()}
                            </span>
                          )}
                          <span className="text-white/70 text-[10px]">
                            وُنار • یلدای ۱۴۰۵
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div
                  className="pt-3 border-t flex items-center gap-2.5"
                  style={{ borderColor: "var(--cd-border)" }}
                >
                  <div className="relative flex-1 group">
                    <button
                      type="button"
                      aria-disabled={authChecked && !isAuthenticated}
                      disabled={downloadingId === card.id}
                      onClick={() => downloadCardPng(card)}
                      className={`w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all disabled:opacity-60 ${
                        authChecked && !isAuthenticated
                          ? "opacity-70 cursor-not-allowed"
                          : "cursor-pointer"
                      }`}
                      style={{
                        background:
                          "linear-gradient(270deg, #7C2233 0%, #5E1624 100%)",
                        color: "#FFF8EC",
                        boxShadow: "0 8px 18px -8px rgba(100, 30, 43, 0.5)",
                      }}
                    >
                      {authChecked && !isAuthenticated ? (
                        <Lock className="h-3.5 w-3.5" />
                      ) : (
                        <Download className="h-3.5 w-3.5" />
                      )}
                      <span>{downloadingId === card.id ? "در حال ساخت..." : "دانلود تصویر"}</span>
                    </button>

                    {authChecked && !isAuthenticated && (
                      <div
                        role="tooltip"
                        className={`pointer-events-none absolute bottom-full right-1/2 translate-x-1/2 mb-2 w-max max-w-[230px] rounded-xl border px-3 py-1.5 text-[11px] font-semibold shadow-lg transition-all duration-200 z-20 text-center ${
                          loginHintCardId === card.id
                            ? "opacity-100 translate-y-0"
                            : "opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0"
                        }`}
                        style={{
                          backgroundColor: "var(--cd-card)",
                          borderColor: "var(--cd-border-strong)",
                          color: "var(--cd-title)",
                        }}
                      >
                        برای دانلود تصویر ابتدا ورود / ثبت‌نام کنید
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => shareCard(card)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer"
                    style={{
                      backgroundColor: "var(--cd-card)",
                      borderColor: "var(--cd-border)",
                      color:
                        copiedId === card.id
                          ? "var(--cd-green-text)"
                          : "var(--cd-subtitle)",
                    }}
                  >
                    {copiedId === card.id ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>کپی شد</span>
                      </>
                    ) : (
                      <>
                        <Share2 className="h-3.5 w-3.5" />
                        <span>اشتراک‌گذاری</span>
                      </>
                    )}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
