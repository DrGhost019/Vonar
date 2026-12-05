"use client";

import { useEffect, useState } from "react";
import { Mail, Download, Share2, Check } from "lucide-react";

interface CardItem {
  id: string;
  title: string;
  subtitle: string;
  message: string;
  themeColor: string;
  accentColor: string;
  badgeText: string;
}

export default function CardsPage() {
  const [cards, setCards] = useState<CardItem[]>([]);
  const [senderName, setSenderName] = useState("");
  const [receiverName, setReceiverName] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/content?type=cards")
      .then((r) => r.json())
      .then((d) => setCards(d.cards || []));
  }, []);

  function downloadCardPng(card: CardItem) {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1080;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Background
    ctx.fillStyle = card.themeColor;
    ctx.fillRect(0, 0, 1080, 1080);

    // Inner ornamental frame
    ctx.strokeStyle = card.accentColor;
    ctx.lineWidth = 6;
    ctx.strokeRect(48, 48, 984, 984);

    ctx.textAlign = "center";
    ctx.direction = "rtl";

    // Badge
    ctx.fillStyle = card.accentColor;
    ctx.font = "600 28px Vazirmatn, Tahoma, sans-serif";
    ctx.fillText(card.badgeText, 540, 150);

    // Receiver
    if (receiverName.trim()) {
      ctx.fillStyle = "#F8F1E7";
      ctx.font = "600 34px Vazirmatn, Tahoma, sans-serif";
      ctx.fillText(`تقدیم به ${receiverName.trim()} عزیز`, 540, 240);
    }

    // Title
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "800 58px Vazirmatn, Tahoma, sans-serif";
    ctx.fillText(card.title, 540, 380);

    // Subtitle
    ctx.fillStyle = card.accentColor;
    ctx.font = "500 32px Vazirmatn, Tahoma, sans-serif";
    ctx.fillText(card.subtitle, 540, 455);

    // Message wrapped
    ctx.fillStyle = "#F8F1E7";
    ctx.font = "400 34px Vazirmatn, Tahoma, sans-serif";
    const words = card.message.split(" ");
    let line = "";
    let y = 570;
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > 820) {
        ctx.fillText(line, 540, y);
        line = w;
        y += 58;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, 540, y);

    // Sender & Vonar signature
    if (senderName.trim()) {
      ctx.fillStyle = card.accentColor;
      ctx.font = "700 32px Vazirmatn, Tahoma, sans-serif";
      ctx.fillText(`با مهر، ${senderName.trim()}`, 540, 890);
    }

    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.font = "500 24px Vazirmatn, Tahoma, sans-serif";
    ctx.fillText("وُنار • جشن آنلاین شب یلدا از vo.", 540, 965);

    const link = document.createElement("a");
    link.download = `vonar-yalda-card-${card.id.slice(0, 6)}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  }

  async function shareCard(card: CardItem) {
    const text = `${receiverName ? `تقدیم به ${receiverName} عزیز:\n` : ""}${card.title}\n${card.message}${senderName ? `\n— از طرف ${senderName}` : ""}\n\nساخته‌شده در وُنار (vo.)`;
    if (navigator.share) {
      try {
        await navigator.share({ title: card.title, text });
        return;
      } catch {
        // fallback
      }
    }
    await navigator.clipboard.writeText(text);
    setCopiedId(card.id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="text-center max-w-2xl mx-auto">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-vonar-pomegranate/10 px-3.5 py-1 text-xs font-semibold text-vonar-pomegranate">
          <Mail className="h-3.5 w-3.5" /> طراحی‌شده با هویت بصری وُنار
        </span>
        <h1 className="mt-3 text-3xl font-extrabold text-vonar-crimson">کارت تبریک یلدایی</h1>
        <p className="mt-2 text-sm text-vonar-muted">
          می‌تونی نام خودت و مخاطبت رو اضافه کنی و کارت تبریک رو با کیفیت بالا دانلود یا به اشتراک بذاری.
        </p>
      </div>

      <div className="card-vonar p-5 max-w-2xl mx-auto grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold mb-1">نام گیرنده (اختیاری)</label>
          <input
            type="text"
            value={receiverName}
            onChange={(e) => setReceiverName(e.target.value)}
            placeholder="مثلاً: مامان و بابا"
            className="input-vonar"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">نام فرستنده (اختیاری)</label>
          <input
            type="text"
            value={senderName}
            onChange={(e) => setSenderName(e.target.value)}
            placeholder="مثلاً: رضا"
            className="input-vonar"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {cards.map((card) => (
          <div key={card.id} className="card-vonar overflow-hidden flex flex-col">
            <div
              className="p-6 text-white min-h-[260px] flex flex-col justify-between relative"
              style={{ backgroundColor: card.themeColor }}
            >
              <div
                className="rounded-xl border p-4 h-full flex flex-col justify-between"
                style={{ borderColor: `${card.accentColor}66` }}
              >
                <div className="flex items-center justify-between text-[11px]" style={{ color: card.accentColor }}>
                  <span className="font-semibold">{card.badgeText}</span>
                  <span>🍉</span>
                </div>
                <div className="my-4 space-y-2 text-center">
                  {receiverName.trim() && (
                    <p className="text-xs text-white/80">تقدیم به {receiverName.trim()} عزیز</p>
                  )}
                  <h2 className="text-xl font-extrabold">{card.title}</h2>
                  <p className="text-xs font-medium" style={{ color: card.accentColor }}>
                    {card.subtitle}
                  </p>
                  <p className="text-xs leading-6 text-white/90 pt-1">{card.message}</p>
                </div>
                <div className="text-center text-[11px] text-white/75">
                  {senderName.trim() ? `با مهر، ${senderName.trim()}` : "وُنار • vo."}
                </div>
              </div>
            </div>

            <div className="p-4 flex gap-2 bg-white">
              <button
                type="button"
                onClick={() => downloadCardPng(card)}
                className="btn-primary flex-1 text-xs py-2"
              >
                <Download className="h-3.5 w-3.5" /> دانلود تصویر
              </button>
              <button
                type="button"
                onClick={() => shareCard(card)}
                className="btn-secondary flex-1 text-xs py-2"
              >
                {copiedId === card.id ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" /> کپی شد
                  </>
                ) : (
                  <>
                    <Share2 className="h-3.5 w-3.5" /> اشتراک‌گذاری
                  </>
                )}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
