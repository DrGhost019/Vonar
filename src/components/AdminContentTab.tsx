"use client";

import { useEffect, useMemo, useState } from "react";
import { BookOpen, Sparkles, Mail, Plus, Trash2, Search, Loader2 } from "lucide-react";

type SubTab = "poems" | "facts" | "cards";

type PoemItem = {
  id: string;
  title: string;
  poet: string;
  category: string;
  content: string;
  interpretation?: string | null;
};

type FactItem = {
  id: string;
  title: string;
  category: string;
  content: string;
  answer?: string | null;
};

type CardItem = {
  id: string;
  title: string;
  message: string;
  themeColor: string;
  badgeText: string;
};

const POEM_CATEGORIES = [
  { value: "HAFEZ", label: "حافظ" },
  { value: "SAADI", label: "سعدی" },
  { value: "RUMI", label: "مولانا" },
  { value: "WINTER_NIGHT", label: "شب یلدا" },
  { value: "SHORT_QUOTE", label: "متن و جملات کوتاه" },
];

const FACT_CATEGORIES = [
  { value: "HISTORY", label: "تاریخچه یلدا" },
  { value: "CITY_CUSTOMS", label: "آداب و رسوم شهرها" },
  { value: "CHELLEH_STORIES", label: "داستان‌های چله" },
  { value: "SYMBOLS", label: "نمادهای یلدا" },
  { value: "TRADITIONAL_RIDDLE", label: "چیستان سنتی" },
];

const CARD_COLORS = [
  { value: "#641E2B", label: "اناری وُنار" },
  { value: "#27533F", label: "سبز یلدایی" },
  { value: "#4A1828", label: "شرابی شب" },
  { value: "#7A283B", label: "یاقوتی گرم" },
];

export function AdminContentTab({ onToast }: { onToast: (msg: string) => void }) {
  const [subTab, setSubTab] = useState<SubTab>("poems");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const [poems, setPoems] = useState<PoemItem[]>([]);
  const [facts, setFacts] = useState<FactItem[]>([]);
  const [cards, setCards] = useState<CardItem[]>([]);

  // Poem form
  const [poemTitle, setPoemTitle] = useState("");
  const [poemPoet, setPoemPoet] = useState("");
  const [poemCat, setPoemCat] = useState("WINTER_NIGHT");
  const [poemContent, setPoemContent] = useState("");
  const [poemInterp, setPoemInterp] = useState("");

  // Fact form
  const [factTitle, setFactTitle] = useState("");
  const [factCat, setFactCat] = useState("HISTORY");
  const [factContent, setFactContent] = useState("");
  const [factAnswer, setFactAnswer] = useState("");

  // Card form
  const [cardTitle, setCardTitle] = useState("");
  const [cardMessage, setCardMessage] = useState("");
  const [cardColor, setCardColor] = useState("#641E2B");

  async function loadContent() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/content");
      const data = await res.json();
      if (res.ok) {
        setPoems(data.poems || []);
        setFacts(data.facts || []);
        setCards(data.cards || []);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadContent();
  }, []);

  async function handleCreatePoem(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "poem",
          title: poemTitle,
          poet: poemPoet || "شاعر ناشناس",
          category: poemCat,
          content: poemContent,
          interpretation: poemInterp || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onToast(data.error || "خطا در ثبت شعر");
        return;
      }
      setPoemTitle("");
      setPoemPoet("");
      setPoemContent("");
      setPoemInterp("");
      onToast("شعر جدید با موفقیت به بخش اشعار یلدا اضافه شد.");
      await loadContent();
    } finally {
      setSaving(false);
    }
  }

  async function handleCreateFact(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "fact",
          title: factTitle,
          category: factCat,
          content: factContent,
          answer: factCat === "TRADITIONAL_RIDDLE" ? factAnswer : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onToast(data.error || "خطا در ثبت دانستنی");
        return;
      }
      setFactTitle("");
      setFactContent("");
      setFactAnswer("");
      onToast("مورد جدید با موفقیت به دانستنی‌ها و چیستان‌ها اضافه شد.");
      await loadContent();
    } finally {
      setSaving(false);
    }
  }

  async function handleCreateCard(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "card",
          title: cardTitle,
          message: cardMessage,
          themeColor: cardColor,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onToast(data.error || "خطا در ثبت کارت تبریک");
        return;
      }
      setCardTitle("");
      setCardMessage("");
      onToast("کارت تبریک جدید با موفقیت اضافه شد.");
      await loadContent();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(kind: "poem" | "fact" | "card", id: string, label: string) {
    if (!confirm(`آیا از حذف «${label}» مطمئن هستید؟ این عملیات قابل بازگشت نیست.`)) return;
    setDeletingId(id);
    try {
      const res = await fetch(`/api/admin/content?kind=${kind}&id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        onToast(data.error || "خطا در حذف مورد");
        return;
      }
      onToast("مورد انتخاب‌شده با موفقیت حذف شد.");
      await loadContent();
    } finally {
      setDeletingId(null);
    }
  }

  const q = query.trim().toLowerCase();

  const filteredPoems = useMemo(
    () =>
      poems.filter(
        (p) =>
          !q ||
          p.title.toLowerCase().includes(q) ||
          p.poet.toLowerCase().includes(q) ||
          p.content.toLowerCase().includes(q)
      ),
    [poems, q]
  );

  const filteredFacts = useMemo(
    () =>
      facts.filter(
        (f) =>
          !q ||
          f.title.toLowerCase().includes(q) ||
          f.content.toLowerCase().includes(q)
      ),
    [facts, q]
  );

  const filteredCards = useMemo(
    () =>
      cards.filter(
        (c) =>
          !q ||
          c.title.toLowerCase().includes(q) ||
          c.message.toLowerCase().includes(q)
      ),
    [cards, q]
  );

  const poemCatLabel = (val: string) => POEM_CATEGORIES.find((c) => c.value === val)?.label || val;
  const factCatLabel = (val: string) => FACT_CATEGORIES.find((c) => c.value === val)?.label || val;

  return (
    <div className="space-y-6">
      {/* Sub-tabs + Search */}
      <div className="card-vonar p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => { setSubTab("poems"); setQuery(""); }}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all ${
              subTab === "poems"
                ? "bg-[var(--ad-crimson)] text-white shadow-sm"
                : "bg-[var(--ad-surface-alt)] text-[var(--ad-text)] border border-[var(--ad-border)] hover:opacity-90"
            }`}
          >
            <BookOpen className="h-4 w-4" />
            اشعار یلدا ({poems.length})
          </button>
          <button
            type="button"
            onClick={() => { setSubTab("facts"); setQuery(""); }}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all ${
              subTab === "facts"
                ? "bg-[var(--ad-crimson)] text-white shadow-sm"
                : "bg-[var(--ad-surface-alt)] text-[var(--ad-text)] border border-[var(--ad-border)] hover:opacity-90"
            }`}
          >
            <Sparkles className="h-4 w-4" />
            دانستنی‌ها و چیستان ({facts.length})
          </button>
          <button
            type="button"
            onClick={() => { setSubTab("cards"); setQuery(""); }}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all ${
              subTab === "cards"
                ? "bg-[var(--ad-crimson)] text-white shadow-sm"
                : "bg-[var(--ad-surface-alt)] text-[var(--ad-text)] border border-[var(--ad-border)] hover:opacity-90"
            }`}
          >
            <Mail className="h-4 w-4" />
            کارت‌های تبریک ({cards.length})
          </button>
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="h-4 w-4 text-[var(--ad-muted)] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="جستجو در عنوان یا متن..."
            className="input-vonar pr-10 pl-4 text-xs"
          />
        </div>
      </div>

      {loading ? (
        <div className="card-vonar p-10 flex items-center justify-center gap-2 text-xs text-[var(--ad-muted)]">
          <Loader2 className="h-4 w-4 animate-spin" />
          در حال بارگذاری محتوا...
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Form Column */}
          <div className="xl:col-span-5 card-vonar p-5 space-y-4">
            {subTab === "poems" && (
              <form onSubmit={handleCreatePoem} className="space-y-3.5">
                <h3 className="text-sm font-extrabold text-[var(--ad-crimson)] flex items-center gap-2">
                  <Plus className="h-4 w-4" /> افزودن شعر جدید به بخش اشعار یلدا
                </h3>
                <div>
                  <label className="block text-[11px] font-bold mb-1">عنوان شعر</label>
                  <input
                    type="text"
                    required
                    value={poemTitle}
                    onChange={(e) => setPoemTitle(e.target.value)}
                    placeholder="مثلاً: شب چله در کویر"
                    className="input-vonar text-xs"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold mb-1">نام شاعر</label>
                    <input
                      type="text"
                      value={poemPoet}
                      onChange={(e) => setPoemPoet(e.target.value)}
                      placeholder="مثلاً: حافظ شیرازی"
                      className="input-vonar text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold mb-1">دسته‌بندی</label>
                    <select
                      value={poemCat}
                      onChange={(e) => setPoemCat(e.target.value)}
                      className="input-vonar text-xs"
                    >
                      {POEM_CATEGORIES.map((c) => (
                        <option key={c.value} value={c.value}>{c.label}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-bold mb-1">متن شعر یا قطعه ادبی</label>
                  <textarea
                    required
                    rows={4}
                    value={poemContent}
                    onChange={(e) => setPoemContent(e.target.value)}
                    placeholder="ابیات یا متن شعر را اینجا بنویسید..."
                    className="input-vonar text-xs leading-6"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold mb-1">توضیح یا برداشت کوتاه (اختیاری)</label>
                  <input
                    type="text"
                    value={poemInterp}
                    onChange={(e) => setPoemInterp(e.target.value)}
                    placeholder="توضیح کوتاه درباره شعر..."
                    className="input-vonar text-xs"
                  />
                </div>
                <button type="submit" disabled={saving} className="btn-primary w-full justify-center">
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                  ثبت شعر جدید
                </button>
              </form>
            )}

            {subTab === "facts" && (
              <form onSubmit={handleCreateFact} className="space-y-3.5">
                <h3 className="text-sm font-extrabold text-[var(--ad-crimson)] flex items-center gap-2">
                  <Plus className="h-4 w-4" /> افزودن دانستنی یا چیستان جدید
                </h3>
                <div>
                  <label className="block text-[11px] font-bold mb-1">عنوان</label>
                  <input
                    type="text"
                    required
                    value={factTitle}
                    onChange={(e) => setFactTitle(e.target.value)}
                    placeholder="مثلاً: فلسفه انار در سفره یلدا"
                    className="input-vonar text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold mb-1">دسته‌بندی</label>
                  <select
                    value={factCat}
                    onChange={(e) => setFactCat(e.target.value)}
                    className="input-vonar text-xs"
                  >
                    {FACT_CATEGORIES.map((c) => (
                      <option key={c.value} value={c.value}>{c.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold mb-1">
                    {factCat === "TRADITIONAL_RIDDLE" ? "متن چیستان" : "متن دانستنی"}
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={factContent}
                    onChange={(e) => setFactContent(e.target.value)}
                    placeholder="متن کامل را بنویسید..."
                    className="input-vonar text-xs leading-6"
                  />
                </div>
                {factCat === "TRADITIONAL_RIDDLE" && (
                  <div>
                    <label className="block text-[11px] font-bold mb-1">پاسخ چیستان</label>
                    <input
                      type="text"
                      required
                      value={factAnswer}
                      onChange={(e) => setFactAnswer(e.target.value)}
                      placeholder="پاسخ دقیق چیستان..."
                      className="input-vonar text-xs"
                    />
                  </div>
                )}
                <button type="submit" disabled={saving} className="btn-primary w-full justify-center">
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                  ثبت مورد جدید
                </button>
              </form>
            )}

            {subTab === "cards" && (
              <form onSubmit={handleCreateCard} className="space-y-3.5">
                <h3 className="text-sm font-extrabold text-[var(--ad-crimson)] flex items-center gap-2">
                  <Plus className="h-4 w-4" /> افزودن کارت تبریک جدید
                </h3>
                <div>
                  <label className="block text-[11px] font-bold mb-1">عنوان کارت تبریک</label>
                  <input
                    type="text"
                    required
                    value={cardTitle}
                    onChange={(e) => setCardTitle(e.target.value)}
                    placeholder="مثلاً: تبریک صمیمانه یلدا"
                    className="input-vonar text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold mb-1">متن پیام روی کارت</label>
                  <textarea
                    required
                    rows={4}
                    value={cardMessage}
                    onChange={(e) => setCardMessage(e.target.value)}
                    placeholder="متن گرم و یلدایی کارت را بنویسید..."
                    className="input-vonar text-xs leading-6"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold mb-1">تم رنگی کارت</label>
                  <select
                    value={cardColor}
                    onChange={(e) => setCardColor(e.target.value)}
                    className="input-vonar text-xs"
                  >
                    {CARD_COLORS.map((c) => (
                      <option key={c.value} value={c.value}>{c.label}</option>
                    ))}
                  </select>
                </div>
                <p className="text-[11px] text-[var(--ad-muted)]">
                  نشان روی همه کارت‌ها به صورت خودکار «یلدای ۱۴۰۵ • وُنار» ثبت می‌شود تا یکدستی صفحه کارت تبریک حفظ شود.
                </p>
                <button type="submit" disabled={saving} className="btn-primary w-full justify-center">
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                  ثبت کارت تبریک
                </button>
              </form>
            )}
          </div>

          {/* List Column */}
          <div className="xl:col-span-7 card-vonar p-5 space-y-3">
            <h3 className="text-sm font-extrabold text-[var(--ad-crimson)]">
              {subTab === "poems" && `فهرست اشعار یلدا (${filteredPoems.length})`}
              {subTab === "facts" && `فهرست دانستنی‌ها و چیستان‌ها (${filteredFacts.length})`}
              {subTab === "cards" && `فهرست کارت‌های تبریک (${filteredCards.length})`}
            </h3>

            <div className="space-y-2.5 max-h-[540px] overflow-y-auto pl-1">
              {subTab === "poems" && (
                filteredPoems.length === 0 ? (
                  <p className="text-xs text-[var(--ad-muted)] py-6 text-center">موردی یافت نشد.</p>
                ) : (
                  filteredPoems.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-start justify-between gap-3 rounded-2xl border border-[var(--ad-border)] bg-[var(--ad-surface-alt)] p-3.5 text-xs"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-[var(--ad-text)]">{p.title}</span>
                          <span className="rounded-full px-2.5 py-0.5 text-[10px] font-bold bg-[var(--ad-crimson)]/15 text-[var(--ad-crimson)]">
                            {poemCatLabel(p.category)}
                          </span>
                          <span className="text-[11px] text-[var(--ad-muted)]">({p.poet})</span>
                        </div>
                        <p className="text-[11px] text-[var(--ad-muted)] line-clamp-2 leading-5">{p.content}</p>
                      </div>
                      <button
                        type="button"
                        disabled={deletingId === p.id}
                        onClick={() => handleDelete("poem", p.id, p.title)}
                        title="حذف شعر"
                        className="shrink-0 inline-flex items-center gap-1 rounded-xl border border-red-500/30 bg-red-500/10 px-2.5 py-1.5 text-[11px] font-bold text-red-500 hover:bg-red-500/20 transition-colors disabled:opacity-50"
                      >
                        {deletingId === p.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                        حذف
                      </button>
                    </div>
                  ))
                )
              )}

              {subTab === "facts" && (
                filteredFacts.length === 0 ? (
                  <p className="text-xs text-[var(--ad-muted)] py-6 text-center">موردی یافت نشد.</p>
                ) : (
                  filteredFacts.map((f) => (
                    <div
                      key={f.id}
                      className="flex items-start justify-between gap-3 rounded-2xl border border-[var(--ad-border)] bg-[var(--ad-surface-alt)] p-3.5 text-xs"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-[var(--ad-text)]">{f.title}</span>
                          <span className="rounded-full px-2.5 py-0.5 text-[10px] font-bold bg-[var(--ad-green)]/15 text-[var(--ad-green)]">
                            {factCatLabel(f.category)}
                          </span>
                        </div>
                        <p className="text-[11px] text-[var(--ad-muted)] line-clamp-2 leading-5">{f.content}</p>
                        {f.answer && (
                          <p className="text-[11px] font-bold text-[var(--ad-green)]">پاسخ: {f.answer}</p>
                        )}
                      </div>
                      <button
                        type="button"
                        disabled={deletingId === f.id}
                        onClick={() => handleDelete("fact", f.id, f.title)}
                        title="حذف مورد"
                        className="shrink-0 inline-flex items-center gap-1 rounded-xl border border-red-500/30 bg-red-500/10 px-2.5 py-1.5 text-[11px] font-bold text-red-500 hover:bg-red-500/20 transition-colors disabled:opacity-50"
                      >
                        {deletingId === f.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                        حذف
                      </button>
                    </div>
                  ))
                )
              )}

              {subTab === "cards" && (
                filteredCards.length === 0 ? (
                  <p className="text-xs text-[var(--ad-muted)] py-6 text-center">موردی یافت نشد.</p>
                ) : (
                  filteredCards.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-start justify-between gap-3 rounded-2xl border border-[var(--ad-border)] bg-[var(--ad-surface-alt)] p-3.5 text-xs"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <span
                          className="mt-1 h-4 w-4 shrink-0 rounded-full border border-white/30"
                          style={{ backgroundColor: c.themeColor }}
                        />
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-[var(--ad-text)]">{c.title}</span>
                            <span className="text-[10px] text-[var(--ad-muted)]">{c.badgeText}</span>
                          </div>
                          <p className="text-[11px] text-[var(--ad-muted)] line-clamp-2 leading-5">{c.message}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={deletingId === c.id}
                        onClick={() => handleDelete("card", c.id, c.title)}
                        title="حذف کارت"
                        className="shrink-0 inline-flex items-center gap-1 rounded-xl border border-red-500/30 bg-red-500/10 px-2.5 py-1.5 text-[11px] font-bold text-red-500 hover:bg-red-500/20 transition-colors disabled:opacity-50"
                      >
                        {deletingId === c.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                        حذف
                      </button>
                    </div>
                  ))
                )
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
