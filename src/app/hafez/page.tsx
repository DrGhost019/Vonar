"use client";

import { useState, useMemo } from "react";
import {
  Book,
  BookOpen,
  RefreshCw,
  Copy,
  Check,
  Sparkles,
  Feather,
  ChevronDown,
  Download,
} from "lucide-react";

interface HafezFortune {
  id: string;
  ghazalNumber: number | null;
  title: string;
  poet: string;
  content: string;
  interpretation: string | null;
}

function toPersianDigits(input: string | number): string {
  const map = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
  return String(input).replace(/\d/g, (d) => map[Number(d)]);
}

/**
 * تبدیل متن غزل به آرایه‌ای از ابیات (دو مصرع به دو مصرع)
 */
function parseCouplets(content: string): [string, string][] {
  const cleaned = content.replace(/\r\n/g, "\n").trim();
  if (!cleaned) return [];

  if (cleaned.includes("\n\n")) {
    const blocks = cleaned
      .split(/\n{2,}/)
      .map((b) => b.trim())
      .filter(Boolean);

    const result: [string, string][] = [];
    for (const block of blocks) {
      const lines = block
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);
      for (let i = 0; i < lines.length; i += 2) {
        result.push([lines[i] ?? "", lines[i + 1] ?? ""]);
      }
    }
    return result;
  }

  const lines = cleaned
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  const couplets: [string, string][] = [];
  for (let i = 0; i < lines.length; i += 2) {
    couplets.push([lines[i] ?? "", lines[i + 1] ?? ""]);
  }
  return couplets;
}

/** آیکون انار کامل و بدون دانه */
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

/** رسم مستطیل با گوشه‌های گرد در Canvas */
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
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/** شکستن متن فارسی به خطوط متناسب با عرض مشخص */
function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text.replace(/\r\n/g, "\n").split("\n");
  const allLines: string[] = [];

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      allLines.push("");
      continue;
    }
    const words = trimmed.split(/\s+/);
    let current = "";
    for (const word of words) {
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width <= maxWidth) {
        current = test;
      } else {
        if (current) allLines.push(current);
        current = word;
      }
    }
    if (current) allLines.push(current);
  }
  return allLines;
}

/** بارگذاری ایمن تصویر لوگو برای رسم روی Canvas */
function loadImageSafe(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    const timer = setTimeout(() => resolve(null), 3500);
    img.onload = () => {
      clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      clearTimeout(timer);
      resolve(null);
    };
    img.src = src;
  });
}

export default function HafezPage() {
  const [fortune, setFortune] = useState<HafezFortune | null>(null);
  const [isOpening, setIsOpening] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const couplets = useMemo(
    () => (fortune ? parseCouplets(fortune.content) : []),
    [fortune]
  );

  async function drawFortune() {
    if (isOpening) return;
    setIsOpening(true);
    setError(null);
    setCopied(false);

    try {
      const excludeParam = fortune?.id
        ? `?excludeId=${encodeURIComponent(fortune.id)}`
        : "";
      const [res] = await Promise.all([
        fetch(`/api/hafez${excludeParam}`, { cache: "no-store" }),
        new Promise((resolve) => setTimeout(resolve, 420)),
      ]);

      const data = await res.json();
      if (!res.ok || !data.fortune) {
        throw new Error(data.error || "خطا در دریافت فال حافظ");
      }

      setFortune(data.fortune);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "خطایی در ارتباط با سرور رخ داد."
      );
    } finally {
      setIsOpening(false);
    }
  }

  async function copyFortune() {
    if (!fortune) return;
    const ghazalHeader = fortune.ghazalNumber
      ? `غزل شماره ${toPersianDigits(fortune.ghazalNumber)} دیوان حافظ`
      : `فال حافظ — ${fortune.title}`;

    const poemText = couplets.map(([m1, m2]) => `${m1}\n${m2}`).join("\n\n");

    const fullText = [
      `🍎 ${ghazalHeader}`,
      "",
      poemText,
      "",
      fortune.interpretation ? `✨ تفسیر فال:\n${fortune.interpretation}` : "",
      "",
      "گرفته‌شده از وُنار — تجربه شب یلدا",
    ]
      .filter(Boolean)
      .join("\n");

    try {
      await navigator.clipboard.writeText(fullText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // نادیده گرفتن خطای کلیپ‌بورد
    }
  }

  /** ساخت و دانلود تصویر یادگاری فال به فرمت PNG با تمام ابیات و تفسیر */
  async function downloadFortunePng() {
    if (!fortune || isDownloading) return;
    setIsDownloading(true);

    try {
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }

      const logoImg = await loadImageSafe("/vonar-logo.png");
      const fontFamily = '"IRAN Rounded", Vazirmatn, Tahoma, sans-serif';

      const width = 1080;
      const scale = 2;
      const outerPad = 48;
      const innerPad = 78;
      const contentWidth = width - innerPad * 2;

      const measureCanvas = document.createElement("canvas");
      const mCtx = measureCanvas.getContext("2d");
      if (!mCtx) throw new Error("خطا در آماده‌سازی تصویر");

      mCtx.direction = "rtl";

      mCtx.font = `600 25px ${fontFamily}`;
      const coupletTextMaxW = contentWidth - 96;
      const measuredCouplets = couplets.map(([m1, m2]) => {
        const l1 = wrapTextLines(mCtx, m1, coupletTextMaxW);
        const l2 = m2 ? wrapTextLines(mCtx, m2, coupletTextMaxW) : [];
        const lineCount = l1.length + l2.length;
        const boxHeight = 32 + lineCount * 40 + (l2.length > 0 ? 6 : 0);
        return { l1, l2, boxHeight };
      });

      const coupletsGap = 14;
      const coupletsTotalHeight =
        measuredCouplets.reduce((sum, c) => sum + c.boxHeight, 0) +
        Math.max(0, measuredCouplets.length - 1) * coupletsGap;

      const interpretationText =
        fortune.interpretation ||
        "این غزل نویدبخش گشایش و آرامش در مسیر پیشِ روی توست. با صبر و امید گام بردار.";
      mCtx.font = `500 23px ${fontFamily}`;
      const interpLines = wrapTextLines(mCtx, interpretationText, contentWidth - 84);
      const interpLineHeight = 42;
      const interpCardHeight = 106 + interpLines.length * interpLineHeight + 36;

      const headerHeight = 205;
      const dividerSpace = 62;
      const footerSpace = 105;
      const totalHeight =
        outerPad +
        headerHeight +
        coupletsTotalHeight +
        dividerSpace +
        interpCardHeight +
        footerSpace +
        outerPad;

      const canvas = document.createElement("canvas");
      canvas.width = width * scale;
      canvas.height = Math.ceil(totalHeight) * scale;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("خطا در ساخت تصویر یادگاری");

      ctx.scale(scale, scale);
      ctx.direction = "rtl";

      // ۱. پس‌زمینه کاغذ کرم گرم یلدایی
      const bgGrad = ctx.createLinearGradient(0, 0, 0, totalHeight);
      bgGrad.addColorStop(0, "#FCF5E8");
      bgGrad.addColorStop(0.5, "#F9EFE0");
      bgGrad.addColorStop(1, "#F3E3CA");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, totalHeight);

      const glow = ctx.createRadialGradient(width / 2, 120, 30, width / 2, 120, 520);
      glow.addColorStop(0, "rgba(213, 173, 104, 0.22)");
      glow.addColorStop(1, "rgba(213, 173, 104, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, 600);

      // ۲. قاب دوخطی تذهیب طلایی و عنابی
      drawRoundedRect(
        ctx,
        outerPad,
        outerPad,
        width - outerPad * 2,
        totalHeight - outerPad * 2,
        28
      );
      ctx.strokeStyle = "#C99C54";
      ctx.lineWidth = 2.5;
      ctx.stroke();

      drawRoundedRect(
        ctx,
        outerPad + 12,
        outerPad + 12,
        width - (outerPad + 12) * 2,
        totalHeight - (outerPad + 12) * 2,
        20
      );
      ctx.strokeStyle = "rgba(100, 30, 43, 0.24)";
      ctx.lineWidth = 1.2;
      ctx.stroke();

      const corners: [number, number][] = [
        [outerPad + 24, outerPad + 24],
        [width - outerPad - 24, outerPad + 24],
        [outerPad + 24, totalHeight - outerPad - 24],
        [width - outerPad - 24, totalHeight - outerPad - 24],
      ];
      ctx.fillStyle = "#C99C54";
      for (const [cx, cy] of corners) {
        ctx.beginPath();
        ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // ۳. لوگوی وُنار در بالا سمت چپ
      const headerTop = outerPad + 36;
      if (logoImg && logoImg.naturalWidth > 0) {
        const targetH = 66;
        const ratio = logoImg.naturalWidth / logoImg.naturalHeight;
        const targetW = targetH * ratio;
        ctx.drawImage(logoImg, innerPad, headerTop + 6, targetW, targetH);
      } else {
        ctx.textAlign = "left";
        ctx.fillStyle = "#641E2B";
        ctx.font = `800 32px ${fontFamily}`;
        ctx.fillText("وُنار", innerPad, headerTop + 48);
      }

      // ۴. عنوان و شماره غزل در بالا سمت راست
      const rightX = width - innerPad;

      const badgeText = "یادگاری فال حافظ • شب یلدا";
      ctx.font = `600 18px ${fontFamily}`;
      const badgeW = ctx.measureText(badgeText).width + 36;
      drawRoundedRect(ctx, rightX - badgeW, headerTop, badgeW, 36, 18);
      ctx.fillStyle = "rgba(100, 30, 43, 0.1)";
      ctx.fill();
      ctx.strokeStyle = "rgba(201, 156, 84, 0.55)";
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.textAlign = "right";
      ctx.fillStyle = "#641E2B";
      ctx.fillText(badgeText, rightX - 18, headerTop + 25);

      const ghazalTitle = fortune.ghazalNumber
        ? `غزل شماره ${toPersianDigits(fortune.ghazalNumber)}`
        : "غزل حافظ شیرازی";
      ctx.font = `800 40px ${fontFamily}`;
      ctx.fillStyle = "#641E2B";
      ctx.fillText(ghazalTitle, rightX, headerTop + 92);

      ctx.font = `500 20px ${fontFamily}`;
      ctx.fillStyle = "#8A6B52";
      ctx.fillText("لسان‌الغیب حافظ شیرازی", rightX, headerTop + 128);

      let cursorY = outerPad + headerHeight - 18;
      ctx.beginPath();
      ctx.moveTo(innerPad, cursorY);
      ctx.lineTo(width - innerPad, cursorY);
      ctx.strokeStyle = "rgba(201, 156, 84, 0.45)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.save();
      ctx.translate(width / 2, cursorY);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = "#C99C54";
      ctx.fillRect(-5, -5, 10, 10);
      ctx.restore();

      cursorY += 26;

      // ۵. رسم تمام ابیات (دو مصرع به دو مصرع)
      for (let i = 0; i < measuredCouplets.length; i++) {
        const { l1, l2, boxHeight } = measuredCouplets[i];

        drawRoundedRect(ctx, innerPad, cursorY, contentWidth, boxHeight, 16);
        ctx.fillStyle =
          i % 2 === 0
            ? "rgba(255, 253, 248, 0.82)"
            : "rgba(248, 238, 223, 0.72)";
        ctx.fill();
        ctx.strokeStyle = "rgba(201, 156, 84, 0.32)";
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.textAlign = "center";
        ctx.font = `700 17px ${fontFamily}`;
        ctx.fillStyle = "#B08346";
        ctx.fillText(
          toPersianDigits(i + 1),
          width - innerPad - 26,
          cursorY + 42
        );

        let lineY = cursorY + 43;
        ctx.font = `600 25px ${fontFamily}`;
        ctx.fillStyle = "#3A1E24";
        ctx.textAlign = "right";
        for (const line of l1) {
          ctx.fillText(line, width - innerPad - 56, lineY);
          lineY += 40;
        }

        if (l2.length > 0) {
          lineY += 6;
          ctx.fillStyle = "#5B2B34";
          ctx.textAlign = "left";
          for (const line of l2) {
            ctx.fillText(line, innerPad + 36, lineY);
            lineY += 40;
          }
        }

        cursorY += boxHeight + coupletsGap;
      }

      // ۶. جداکننده تزئینی بین غزل و تفسیر
      cursorY += 18;
      ctx.beginPath();
      ctx.moveTo(innerPad + 90, cursorY);
      ctx.lineTo(width - innerPad - 90, cursorY);
      ctx.strokeStyle = "rgba(201, 156, 84, 0.5)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.save();
      ctx.translate(width / 2, cursorY);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = "#A83246";
      ctx.fillRect(-6, -6, 12, 12);
      ctx.restore();

      cursorY += 30;

      // ۷. کارت شیک تفسیر و تعبیر فال
      drawRoundedRect(ctx, innerPad, cursorY, contentWidth, interpCardHeight, 22);
      ctx.fillStyle = "#FFFDF9";
      ctx.fill();
      ctx.strokeStyle = "rgba(201, 156, 84, 0.55)";
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.save();
      drawRoundedRect(ctx, innerPad, cursorY, contentWidth, interpCardHeight, 22);
      ctx.clip();
      ctx.fillStyle = "#641E2B";
      ctx.fillRect(innerPad, cursorY, contentWidth, 7);
      ctx.restore();

      ctx.textAlign = "right";
      ctx.font = `800 26px ${fontFamily}`;
      ctx.fillStyle = "#641E2B";
      ctx.fillText("تفسیر و تعبیر فال تو", width - innerPad - 40, cursorY + 58);

      ctx.beginPath();
      ctx.moveTo(innerPad + 40, cursorY + 76);
      ctx.lineTo(width - innerPad - 40, cursorY + 76);
      ctx.strokeStyle = "rgba(201, 156, 84, 0.3)";
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.font = `500 23px ${fontFamily}`;
      ctx.fillStyle = "#3D2724";
      ctx.textAlign = "right";
      let interpY = cursorY + 118;
      for (const line of interpLines) {
        if (line) {
          ctx.fillText(line, width - innerPad - 40, interpY);
        }
        interpY += interpLineHeight;
      }

      // ۸. پاورقی یادگاری
      const footerY = totalHeight - outerPad - 42;
      ctx.textAlign = "center";
      ctx.font = `600 19px ${fontFamily}`;
      ctx.fillStyle = "#8C6850";
      ctx.fillText(
        "وُنار • یادگاری شب یلدا و خلوت با دیوان خواجه شیراز",
        width / 2,
        footerY
      );

      // ۹. دانلود فایل PNG با نام vonar-ghazal-[number].png
      const fileNum = fortune.ghazalNumber ?? "hafez";
      const fileName = `vonar-ghazal-${fileNum}.png`;

      const dataUrl = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.download = fileName;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "خطا در ساخت تصویر یادگاری فال."
      );
    } finally {
      setIsDownloading(false);
    }
  }

  return (
    <main className="hafez-theme min-h-[calc(100vh-5rem)] py-8 sm:py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* استایل اختصاصی لایت و دارک مود وابسته به کلاس html.dark (کاملاً مستقل از تم سیستم‌عامل) */}
      <style>{`
        .hafez-theme {
          --hz-glow: rgba(213, 173, 104, 0.24);
          --hz-badge-bg: rgba(255, 253, 249, 0.94);
          --hz-badge-border: rgba(213, 173, 104, 0.5);
          --hz-badge-text: #641E2B;
          --hz-pomegranate: #A83246;
          --hz-title: #641E2B;
          --hz-subtitle: #5E4A43;
          --hz-cover-bg: linear-gradient(135deg, #6B1D2C 0%, #86293B 48%, #561622 100%);
          --hz-cover-shadow: 0 26px 65px -20px rgba(74, 20, 30, 0.32);
          --hz-page-right-bg: #FFFBF3;
          --hz-page-left-bg: #FAF2E3;
          --hz-page-border: rgba(213, 173, 104, 0.34);
          --hz-frame-border: rgba(213, 173, 104, 0.28);
          --hz-meta: #8A6B52;
          --hz-accent: #A83246;
          --hz-accent-soft: rgba(100, 30, 43, 0.08);
          --hz-poem-1: #3A1E24;
          --hz-poem-2: #572A33;
          --hz-couplet-bg: rgba(246, 236, 220, 0.72);
          --hz-couplet-border: rgba(213, 173, 104, 0.28);
          --hz-couplet-num: #B08346;
          --hz-arch-bg: linear-gradient(180deg, #FFFDF8 0%, #FAF0DE 58%, #F4E6CE 100%);
          --hz-arch-border: rgba(213, 173, 104, 0.48);
          --hz-interp-card-bg: #FFFFFF;
          --hz-interp-text: #3B2521;
          --hz-btn-sec-bg: #FFFDF8;
          --hz-btn-sec-hover: #F5E9D6;
          --hz-btn-sec-text: #641E2B;
          --hz-check: #315C48;
          --hz-spine: linear-gradient(90deg, rgba(60,25,20,0) 0%, rgba(60,25,20,0.08) 46%, rgba(40,15,15,0.15) 50%, rgba(60,25,20,0.08) 54%, rgba(60,25,20,0) 100%);
        }

        html.dark .hafez-theme {
          --hz-glow: rgba(213, 173, 104, 0.14);
          --hz-badge-bg: rgba(36, 19, 25, 0.92);
          --hz-badge-border: rgba(213, 173, 104, 0.35);
          --hz-badge-text: #F2CC8B;
          --hz-pomegranate: #E56B7F;
          --hz-title: #F8E7D2;
          --hz-subtitle: #CBB8AE;
          --hz-cover-bg: linear-gradient(135deg, #43101A 0%, #5D1926 48%, #340C14 100%);
          --hz-cover-shadow: 0 28px 80px -18px rgba(0, 0, 0, 0.78);
          --hz-page-right-bg: #1C1116;
          --hz-page-left-bg: #160D11;
          --hz-page-border: rgba(213, 173, 104, 0.22);
          --hz-frame-border: rgba(213, 173, 104, 0.16);
          --hz-meta: #C5A47A;
          --hz-accent: #F2CC8B;
          --hz-accent-soft: rgba(213, 173, 104, 0.14);
          --hz-poem-1: #F5E8DC;
          --hz-poem-2: #E6D0BE;
          --hz-couplet-bg: rgba(38, 23, 28, 0.85);
          --hz-couplet-border: rgba(213, 173, 104, 0.16);
          --hz-couplet-num: rgba(213, 173, 104, 0.8);
          --hz-arch-bg: linear-gradient(180deg, #26161C 0%, #1E1116 58%, #170C10 100%);
          --hz-arch-border: rgba(213, 173, 104, 0.3);
          --hz-interp-card-bg: rgba(36, 20, 26, 0.92);
          --hz-interp-text: #EFE0D2;
          --hz-btn-sec-bg: #24141A;
          --hz-btn-sec-hover: #311B23;
          --hz-btn-sec-text: #F2CC8B;
          --hz-check: #69C49D;
          --hz-spine: linear-gradient(90deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.28) 46%, rgba(0,0,0,0.45) 50%, rgba(0,0,0,0.28) 54%, rgba(0,0,0,0) 100%);
        }

        .hafez-sec-btn {
          background-color: var(--hz-btn-sec-bg);
          color: var(--hz-btn-sec-text);
          border-color: rgba(213, 173, 104, 0.5);
        }
        .hafez-sec-btn:hover {
          background-color: var(--hz-btn-sec-hover);
        }
      `}</style>

      {/* هاله نور گرم پای کرسی در پس‌زمینه */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[420px]"
        style={{
          background:
            "radial-gradient(ellipse 65% 55% at 50% 10%, var(--hz-glow), transparent 72%)",
        }}
      />

      <div className="max-w-5xl mx-auto relative z-10">
        {/* سرصفحه صمیمی شب یلدا */}
        <header className="text-center mb-8 sm:mb-10">
          <div
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border text-xs sm:text-sm font-medium shadow-sm mb-4"
            style={{
              backgroundColor: "var(--hz-badge-bg)",
              borderColor: "var(--hz-badge-border)",
              color: "var(--hz-badge-text)",
            }}
          >
            <WholePomegranateIcon className="w-4 h-4" />
            <span>پای کرسی یلدا • دیوان خواجه شیراز</span>
          </div>

          <h1
            className="text-3xl sm:text-4xl lg:text-[2.6rem] font-extrabold tracking-tight mb-3"
            style={{ color: "var(--hz-title)" }}
          >
            ای حافظِ شیرازی، تو محرمِ هر رازی...
          </h1>
          <p
            className="text-sm sm:text-base max-w-2xl mx-auto leading-relaxed"
            style={{ color: "var(--hz-subtitle)" }}
          >
            در این شب بلند و صمیمی، لحظه‌ای آرام بگیر، نیتت را در دل نگاه دار و صفحه‌ای از دیوان لسان‌الغیب را به نام خودت بگشا.
          </p>
        </header>

        {/* پیام خطا در صورت وجود */}
        {error && (
          <div className="max-w-2xl mx-auto mb-6 rounded-2xl border border-red-400/50 bg-red-500/10 px-5 py-3.5 text-center text-sm text-red-600">
            {error}
          </div>
        )}

        {/* جلد و کتاب دوصفحه‌ای دیوان حافظ */}
        <section
          aria-label="دیوان حافظ"
          className={`relative rounded-[28px] p-3 sm:p-4 transition-all duration-300 ${
            isOpening ? "scale-[0.992] opacity-90" : "scale-100 opacity-100"
          }`}
          style={{
            background: "var(--hz-cover-bg)",
            boxShadow: "var(--hz-cover-shadow)",
          }}
        >
          {/* حاشیه طلاکوب روی جلد */}
          <div className="pointer-events-none absolute inset-2 rounded-[22px] border border-[#D5AD68]/35" />

          {/* نشانک روبانی پایین کتاب */}
          <div
            aria-hidden="true"
            className="hidden sm:block absolute left-1/2 -translate-x-1/2 -bottom-5 w-5 h-9 bg-gradient-to-b from-[#8E2436] to-[#5E1422] shadow-md z-20"
            style={{
              clipPath: "polygon(0 0, 100% 0, 100% 100%, 50% 78%, 0 100%)",
            }}
          />

          {/* دو صفحه باز کتاب (ارتفاع ثابت روی دسکتاپ تا فقط صفحه راست اسکرول شود) */}
          <div
            className="relative grid grid-cols-1 lg:grid-cols-2 rounded-[20px] overflow-hidden min-h-[600px] lg:h-[680px]"
            style={{ backgroundColor: "var(--hz-page-right-bg)" }}
          >
            {/* سایه عطف وسط کتاب روی دسکتاپ */}
            <div
              aria-hidden="true"
              className="hidden lg:block pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-10 z-10"
              style={{ background: "var(--hz-spine)" }}
            />

            {/* ================= صفحه راست کتاب ================= */}
            <div
              className="relative flex flex-col p-6 sm:p-8 lg:p-9 lg:h-full lg:overflow-hidden border-b lg:border-b-0 lg:border-l"
              style={{
                backgroundColor: "var(--hz-page-right-bg)",
                borderColor: "var(--hz-page-border)",
              }}
            >
              {/* قاب گوشه‌دار ظریف تذهیب */}
              <div
                className="pointer-events-none absolute inset-4 rounded-xl border"
                style={{ borderColor: "var(--hz-frame-border)" }}
              />

              {!fortune ? (
                /* حالت قبل از فال: دعای صمیمی شب یلدا */
                <div className="relative z-10 flex flex-col justify-between h-full py-2">
                  <div
                    className="flex items-center justify-between text-xs"
                    style={{ color: "var(--hz-meta)" }}
                  >
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <Feather
                        className="w-3.5 h-3.5"
                        style={{ color: "var(--hz-pomegranate)" }}
                      />
                      خلوتِ شب یلدا
                    </span>
                    <span className="opacity-75">صفحه آغازین</span>
                  </div>

                  <div className="my-auto py-8 text-center space-y-6">
                    <div
                      className="mx-auto w-14 h-14 rounded-2xl border flex items-center justify-center"
                      style={{
                        backgroundColor: "var(--hz-accent-soft)",
                        borderColor: "var(--hz-badge-border)",
                        color: "var(--hz-pomegranate)",
                      }}
                    >
                      <WholePomegranateIcon className="w-7 h-7" />
                    </div>

                    <div className="space-y-3">
                      <p
                        className="text-xs font-semibold tracking-wide"
                        style={{ color: "var(--hz-accent)" }}
                      >
                        نیایش پیش از تفأل
                      </p>
                      <h2
                        className="text-xl sm:text-2xl font-extrabold leading-loose"
                        style={{ color: "var(--hz-title)" }}
                      >
                        ای حافظِ شیرازی، تو محرمِ هر رازی
                        <br />
                        تو را به شاخ نباتت قسم می‌دهم...
                      </h2>
                      <p
                        className="text-sm sm:text-[15px] leading-8 max-w-sm mx-auto"
                        style={{ color: "var(--hz-subtitle)" }}
                      >
                        که هر چه صلاح و مصلحت می‌بینی پیشِ رویم بگشایی و آرزویی که در دل دارم را به روشنی پاسخ دهی.
                      </p>
                    </div>

                    <div
                      className="flex items-center justify-center gap-3 pt-2"
                      style={{ color: "var(--hz-couplet-num)" }}
                    >
                      <span className="h-px w-12 bg-current opacity-40" />
                      <Sparkles className="w-4 h-4" />
                      <span className="h-px w-12 bg-current opacity-40" />
                    </div>
                  </div>

                  <div
                    className="pt-4 border-t text-center"
                    style={{ borderColor: "var(--hz-page-border)" }}
                  >
                    <p
                      className="text-xs sm:text-sm leading-relaxed"
                      style={{ color: "var(--hz-meta)" }}
                    >
                      «شبِ صحبت غنیمت دان که بعد از روزگارِ ما • بسی گردش کند گردون بسی لیل و نهار آرد»
                    </p>
                  </div>
                </div>
              ) : (
                /* حالت پس از فال: نمایش غزل دو مصرع به دو مصرع با اسکرول مستقل فقط در صفحه راست */
                <div className="relative z-10 flex flex-col h-full min-h-0">
                  {/* هدر ثابت صفحه راست */}
                  <div
                    className="shrink-0 flex items-center justify-between gap-3 pb-3.5 mb-3 border-b"
                    style={{ borderColor: "var(--hz-page-border)" }}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold"
                        style={{
                          backgroundColor: "var(--hz-accent-soft)",
                          color: "var(--hz-title)",
                        }}
                      >
                        <WholePomegranateIcon className="w-3.5 h-3.5" />
                        {fortune.ghazalNumber
                          ? `غزل شماره ${toPersianDigits(fortune.ghazalNumber)}`
                          : "غزل حافظ"}
                      </span>
                      <span
                        className="text-xs"
                        style={{ color: "var(--hz-meta)" }}
                      >
                        {toPersianDigits(couplets.length)} بیت
                      </span>
                    </div>
                    <span
                      className="text-xs font-medium"
                      style={{ color: "var(--hz-meta)" }}
                    >
                      {fortune.poet || "حافظ شیرازی"}
                    </span>
                  </div>

                  {/* ناحیه اسکرول مستقل فقط برای ابیات غزل در صفحه راست */}
                  <div
                    className="flex-1 min-h-0 max-h-[430px] lg:max-h-none overflow-y-auto overscroll-contain pl-2 pr-1 py-1 space-y-3"
                    aria-label="متن غزل حافظ"
                  >
                    {couplets.map(([first, second], idx) => (
                      <div
                        key={idx}
                        className="rounded-xl px-3.5 py-2.5 border transition-colors"
                        style={{
                          backgroundColor: "var(--hz-couplet-bg)",
                          borderColor: "var(--hz-couplet-border)",
                        }}
                      >
                        <div className="flex items-start gap-2.5">
                          <span
                            className="shrink-0 mt-1 text-[11px] font-bold w-5 text-center"
                            style={{ color: "var(--hz-couplet-num)" }}
                          >
                            {toPersianDigits(idx + 1)}
                          </span>
                          <div className="flex-1 space-y-1.5 text-[15px] sm:text-base leading-8 font-medium">
                            <p
                              className="text-right"
                              style={{ color: "var(--hz-poem-1)" }}
                            >
                              {first}
                            </p>
                            {second && (
                              <p
                                className="text-left"
                                style={{ color: "var(--hz-poem-2)" }}
                              >
                                {second}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* فوتر ثابت صفحه راست */}
                  <div
                    className="shrink-0 pt-3 mt-2 border-t flex items-center justify-between text-[11px] sm:text-xs"
                    style={{
                      borderColor: "var(--hz-page-border)",
                      color: "var(--hz-meta)",
                    }}
                  >
                    <span>هر چه از دل برآید، لاجرم بر دل نشیند</span>
                    {couplets.length > 7 && (
                      <span
                        className="inline-flex items-center gap-1 font-medium"
                        style={{ color: "var(--hz-accent)" }}
                      >
                        <span>ادامه ابیات</span>
                        <ChevronDown className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* ================= صفحه چپ کتاب ================= */}
            <div
              className="relative flex flex-col p-6 sm:p-8 lg:p-9 lg:h-full lg:overflow-hidden"
              style={{ backgroundColor: "var(--hz-page-left-bg)" }}
            >
              {/* قاب گوشه‌دار تذهیب */}
              <div
                className="pointer-events-none absolute inset-4 rounded-xl border"
                style={{ borderColor: "var(--hz-frame-border)" }}
              />

              {!fortune ? (
                /* حالت قبل از فال: طاق ایرانی + شمسه ۸پر با انیمیشن باز شدن کتاب روی هاور */
                <div className="relative z-10 flex flex-col items-center justify-center h-full py-6">
                  <div
                    className="relative w-full max-w-[340px] rounded-t-[170px] rounded-b-2xl border px-6 pt-12 pb-9 flex flex-col items-center text-center shadow-inner"
                    style={{
                      background: "var(--hz-arch-bg)",
                      borderColor: "var(--hz-arch-border)",
                    }}
                  >
                    <div
                      className="mb-6 flex items-center gap-2"
                      style={{ color: "var(--hz-couplet-num)" }}
                    >
                      <span className="w-8 h-px bg-current opacity-45" />
                      <span className="text-[11px] font-semibold tracking-wider">
                        لسان‌الغیب
                      </span>
                      <span className="w-8 h-px bg-current opacity-45" />
                    </div>

                    {/* دکمه شمسه ۸پر — تنها کلید گرفتن فال */}
                    <button
                      type="button"
                      onClick={drawFortune}
                      disabled={isOpening}
                      aria-label="گرفتن فال حافظ"
                      className="group relative w-44 h-44 flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D5AD68] rounded-full cursor-pointer disabled:cursor-wait"
                    >
                      <span
                        aria-hidden="true"
                        className="absolute inset-3 rounded-2xl border border-[#D5AD68]/65 bg-[#D5AD68]/10 transition-transform duration-700 ease-out group-hover:rotate-45 group-hover:scale-105"
                      />
                      <span
                        aria-hidden="true"
                        className="absolute inset-3 rotate-45 rounded-2xl border border-[#D5AD68]/65 bg-[#641E2B]/5 transition-transform duration-700 ease-out group-hover:rotate-90 group-hover:scale-105"
                      />
                      <span
                        aria-hidden="true"
                        className="absolute inset-0 rounded-full border border-dashed border-[#D5AD68]/55 transition-transform duration-700 group-hover:scale-105 group-hover:rotate-12"
                      />

                      <span className="relative z-10 w-32 h-32 rounded-full bg-gradient-to-br from-[#8B2437] via-[#6D1B2B] to-[#4D111D] text-[#FFF8EC] shadow-[0_14px_30px_-8px_rgba(100,30,43,0.6)] border border-[#D5AD68]/60 flex flex-col items-center justify-center gap-2 transition-transform duration-300 group-hover:scale-105 group-active:scale-95">
                        <span className="relative w-8 h-8 flex items-center justify-center">
                          <Book
                            className="w-7 h-7 text-[#F2CC8B] absolute transition-all duration-300 ease-out opacity-100 scale-100 rotate-0 group-hover:opacity-0 group-hover:scale-75 group-hover:-rotate-12"
                            strokeWidth={1.8}
                          />
                          <BookOpen
                            className="w-8 h-8 text-[#F8DCA4] absolute transition-all duration-300 ease-out opacity-0 scale-75 rotate-12 group-hover:opacity-100 group-hover:scale-110 group-hover:rotate-0"
                            strokeWidth={1.8}
                          />
                        </span>
                        <span className="text-xs font-bold tracking-wide text-[#FBE5BC]">
                          {isOpening ? "در حال گشودن..." : "بزن و فال بگیر"}
                        </span>
                      </span>
                    </button>

                    <div className="mt-7 space-y-1.5">
                      <p
                        className="text-sm font-bold"
                        style={{ color: "var(--hz-title)" }}
                      >
                        دستت را روی شمسه بگذار
                      </p>
                      <p
                        className="text-xs leading-6 max-w-[250px] mx-auto"
                        style={{ color: "var(--hz-meta)" }}
                      >
                        نیت در دل بدار و آرام باش، که پاسخِ دل در کلامِ خواجه نهفته است
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                /* حالت پس از فال: تفسیر غزل + دکمه‌های فال دوباره، دانلود یادگاری و کپی */
                <div className="relative z-10 flex flex-col h-full min-h-0 justify-between">
                  {/* هدر تفسیر */}
                  <div
                    className="shrink-0 flex items-center justify-between pb-3.5 mb-4 border-b"
                    style={{ borderColor: "var(--hz-page-border)" }}
                  >
                    <span
                      className="inline-flex items-center gap-2 text-sm font-extrabold"
                      style={{ color: "var(--hz-title)" }}
                    >
                      <Sparkles className="w-4 h-4 text-[#C2934B]" />
                      تفسیر و تعبیر فال تو
                    </span>
                    <span
                      className="text-xs"
                      style={{ color: "var(--hz-meta)" }}
                    >
                      پیام شب یلدا
                    </span>
                  </div>

                  {/* متن تفسیر */}
                  <div className="flex-1 min-h-0 overflow-y-auto pl-1 flex flex-col justify-center">
                    <div
                      className="rounded-2xl p-5 sm:p-6 border shadow-sm space-y-4"
                      style={{
                        backgroundColor: "var(--hz-interp-card-bg)",
                        borderColor: "var(--hz-page-border)",
                      }}
                    >
                      <p
                        className="text-xs font-semibold"
                        style={{ color: "var(--hz-accent)" }}
                      >
                        مطلع غزل: «{fortune.title}»
                      </p>
                      <p
                        className="text-[15px] sm:text-base leading-9 text-justify"
                        style={{ color: "var(--hz-interp-text)" }}
                      >
                        {fortune.interpretation ||
                          "این غزل نویدبخش گشایش و آرامش در مسیر پیشِ روی توست. با صبر و امید گام بردار."}
                      </p>
                    </div>
                  </div>

                  {/* دکمه‌های پایین صفحه چپ */}
                  <div
                    className="shrink-0 pt-5 mt-4 border-t flex flex-wrap items-center gap-2.5"
                    style={{ borderColor: "var(--hz-page-border)" }}
                  >
                    <button
                      type="button"
                      onClick={drawFortune}
                      disabled={isOpening}
                      className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-l from-[#7C2233] to-[#5E1624] hover:from-[#8D283B] hover:to-[#6E1A2A] text-[#FFF8EC] font-bold text-sm shadow-md transition-all active:scale-[0.98] disabled:opacity-60 cursor-pointer"
                    >
                      <RefreshCw
                        className={`w-4 h-4 ${isOpening ? "animate-spin" : ""}`}
                      />
                      <span>{isOpening ? "در حال گشودن..." : "فال دوباره"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={downloadFortunePng}
                      disabled={isDownloading}
                      className="hafez-sec-btn inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border font-semibold text-sm transition-colors disabled:opacity-60 cursor-pointer"
                    >
                      <Download
                        className={`w-4 h-4 ${isDownloading ? "animate-bounce" : ""}`}
                      />
                      <span>{isDownloading ? "در حال ساخت..." : "دانلود یادگاری"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={copyFortune}
                      aria-label="کپی متن فال"
                      className="hafez-sec-btn inline-flex items-center justify-center gap-1.5 px-3.5 py-3 rounded-xl border font-semibold text-sm transition-colors cursor-pointer"
                    >
                      {copied ? (
                        <>
                          <Check
                            className="w-4 h-4"
                            style={{ color: "var(--hz-check)" }}
                          />
                          <span>کپی شد</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4" />
                          <span>کپی</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}