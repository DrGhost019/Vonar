"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Copy,
  Check,
  Search,
  Feather,
  Sparkles,
  Heart,
} from "lucide-react";

interface PoemItem {
  id: string;
  title: string;
  poet: string;
  category: string;
  content: string;
  likesCount?: number;
}

const CATEGORY_LABELS: Record<string, string> = {
  ALL: "همه اشعار",
  HAFEZ: "حافظ",
  SAADI: "سعدی",
  RUMI: "مولانا",
  WINTER_NIGHT: "زمستان و شب",
  SHORT_QUOTE: "جملات کوتاه یلدایی",
};

function toPersianDigits(input: string | number): string {
  const map = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
  return String(input).replace(/\d/g, (d) => map[Number(d)]);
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

export default function PoetryPage() {
  const [user, setUser] = useState<{ userId: string } | null>(null);
  const [poems, setPoems] = useState<PoemItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [likingId, setLikingId] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("vonar_liked_poems");
      if (saved) setLikedIds(JSON.parse(saved));
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json().catch(() => ({})) : {}))
      .then((d: { user?: { userId: string } | null }) => setUser(d.user || null));

    fetch("/api/content?type=poems", { cache: "no-store" })
      .then((r) => (r.ok ? r.json().catch(() => ({})) : {}))
      .then((d: { poems?: PoemItem[] }) => setPoems(d.poems || []))
      .finally(() => setLoading(false));
  }, []);

  const countsByCategory = useMemo(() => {
    const map: Record<string, number> = { ALL: poems.length };
    for (const p of poems) {
      map[p.category] = (map[p.category] || 0) + 1;
    }
    return map;
  }, [poems]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return poems.filter((p) => {
      if (filter !== "ALL" && p.category !== filter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.poet.toLowerCase().includes(q) ||
        p.content.toLowerCase().includes(q)
      );
    });
  }, [poems, filter, search]);

  async function toggleLike(poemId: string) {
    if (!user || likingId === poemId) return;
    const isLiked = likedIds.includes(poemId);
    const action = isLiked ? "unlike" : "like";

    // آپدیت سریع رابط کاربری
    const nextLiked = isLiked
      ? likedIds.filter((id) => id !== poemId)
      : [...likedIds, poemId];
    setLikedIds(nextLiked);
    try {
      localStorage.setItem("vonar_liked_poems", JSON.stringify(nextLiked));
    } catch {
      // ignore
    }

    setPoems((prev) =>
      prev.map((item) =>
        item.id === poemId
          ? {
              ...item,
              likesCount: Math.max(
                0,
                (item.likesCount || 0) + (action === "like" ? 1 : -1)
              ),
            }
          : item
      )
    );

    setLikingId(poemId);
    try {
      const res = await fetch("/api/poems/like", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ poemId, action }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && typeof data.likesCount === "number") {
        setPoems((prev) =>
          prev.map((item) =>
            item.id === poemId ? { ...item, likesCount: data.likesCount } : item
          )
        );
      }
    } finally {
      setLikingId(null);
    }
  }

  async function copyPoem(p: PoemItem) {
    try {
      await navigator.clipboard.writeText(
        `${p.title}\n\n${p.content}\n— ${p.poet} (وُنار)`
      );
      setCopiedId(p.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <main className="poetry-theme min-h-[calc(100vh-5rem)] py-8 sm:py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      <style>{`
        .poetry-theme {
          --po-glow: rgba(213, 173, 104, 0.24);
          --po-badge-bg: rgba(255, 253, 249, 0.94);
          --po-badge-border: rgba(213, 173, 104, 0.5);
          --po-badge-text: #641E2B;
          --po-pomegranate: #A83246;
          --po-title: #641E2B;
          --po-subtitle: #5E4A43;
          --po-meta: #8A6B52;
          --po-surface: #FFFBF3;
          --po-surface-alt: #FAF2E3;
          --po-card: #FFFFFF;
          --po-border: rgba(213, 173, 104, 0.36);
          --po-border-strong: rgba(213, 173, 104, 0.58);
          --po-ink: #3A1E24;
          --po-accent-soft: rgba(100, 30, 43, 0.08);
          --po-input-bg: #FFFDF9;
          --po-input-border: rgba(213, 173, 104, 0.45);
          --po-shadow: 0 18px 45px -18px rgba(74, 20, 30, 0.16);
          --po-ok-text: #27533F;
        }

        html.dark .poetry-theme {
          --po-glow: rgba(213, 173, 104, 0.14);
          --po-badge-bg: rgba(36, 19, 25, 0.92);
          --po-badge-border: rgba(213, 173, 104, 0.35);
          --po-badge-text: #F2CC8B;
          --po-pomegranate: #E56B7F;
          --po-title: #F8E7D2;
          --po-subtitle: #CBB8AE;
          --po-meta: #C5A47A;
          --po-surface: #1C1116;
          --po-surface-alt: #160D11;
          --po-card: #24141A;
          --po-border: rgba(213, 173, 104, 0.22);
          --po-border-strong: rgba(213, 173, 104, 0.42);
          --po-ink: #F5E8DC;
          --po-accent-soft: rgba(213, 173, 104, 0.14);
          --po-input-bg: #170D11;
          --po-input-border: rgba(213, 173, 104, 0.28);
          --po-shadow: 0 22px 55px -18px rgba(0, 0, 0, 0.65);
          --po-ok-text: #69C49D;
        }

        .poetry-theme .po-input {
          background-color: var(--po-input-bg);
          border: 1px solid var(--po-input-border);
          color: var(--po-ink);
        }
        .poetry-theme .po-input::placeholder {
          color: var(--po-meta);
          opacity: 0.72;
        }
        .poetry-theme .po-input:focus {
          outline: none;
          border-color: #D5AD68;
          box-shadow: 0 0 0 3px rgba(213, 173, 104, 0.2);
        }
      `}</style>

      {/* هاله نور گرم یلدایی */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[420px]"
        style={{
          background:
            "radial-gradient(ellipse 65% 55% at 50% 10%, var(--po-glow), transparent 72%)",
        }}
      />

      <div className="max-w-6xl mx-auto relative z-10 space-y-8">
        {/* ================= سرصفحه ================= */}
        <header className="text-center max-w-2xl mx-auto space-y-3">
          <div
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border text-xs sm:text-sm font-medium shadow-sm"
            style={{
              backgroundColor: "var(--po-badge-bg)",
              borderColor: "var(--po-badge-border)",
              color: "var(--po-badge-text)",
            }}
          >
            <WholePomegranateIcon className="w-4 h-4" />
            <span>گنجینه ادب پارسی • شب چله</span>
          </div>

          <h1
            className="text-3xl sm:text-4xl lg:text-[2.6rem] font-extrabold tracking-tight"
            style={{ color: "var(--po-title)" }}
          >
            اشعار و ادبیات یلدا
          </h1>
          <p
            className="text-sm sm:text-base leading-relaxed"
            style={{ color: "var(--po-subtitle)" }}
          >
            گزیده‌ای صمیمی از اشعار حافظ، سعدی، مولانا، سروده‌های زمستانی و جملات کوتاه ادبی برای دورهمی طولانی‌ترین شب سال.
          </p>
        </header>

        {/* ================= نوار فیلتر دسته‌ها + جستجو ================= */}
        <div
          className="rounded-2xl border p-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
          style={{
            backgroundColor: "var(--po-surface)",
            borderColor: "var(--po-border)",
            boxShadow: "var(--po-shadow)",
          }}
        >
          <div className="flex flex-wrap items-center gap-2">
            {Object.entries(CATEGORY_LABELS).map(([key, label]) => {
              const active = filter === key;
              const count = countsByCategory[key] || 0;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer"
                  style={
                    active
                      ? {
                          background:
                            "linear-gradient(270deg, #7C2233 0%, #5E1624 100%)",
                          color: "#FFF8EC",
                          boxShadow: "0 8px 18px -8px rgba(100, 30, 43, 0.5)",
                        }
                      : {
                          backgroundColor: "var(--po-card)",
                          color: "var(--po-subtitle)",
                          border: "1px solid var(--po-border)",
                        }
                  }
                >
                  <span>{label}</span>
                  <span
                    className="px-1.5 py-0.5 rounded-full text-[10px]"
                    style={
                      active
                        ? {
                            backgroundColor: "rgba(255,255,255,0.18)",
                            color: "#FFF8EC",
                          }
                        : {
                            backgroundColor: "var(--po-accent-soft)",
                            color: "var(--po-title)",
                          }
                    }
                  >
                    {toPersianDigits(count)}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-72 shrink-0">
            <Search
              className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: "var(--po-meta)" }}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="جستجو در عنوان، شاعر یا متن..."
              className="po-input w-full rounded-xl py-2.5 pr-10 pl-4 text-xs sm:text-sm"
            />
          </div>
        </div>

        {/* ================= شبکه کارت‌های اشعار ================= */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="rounded-3xl border p-6 space-y-4 animate-pulse"
                style={{
                  backgroundColor: "var(--po-surface)",
                  borderColor: "var(--po-border)",
                }}
              >
                <div
                  className="h-5 w-1/2 rounded-lg"
                  style={{ backgroundColor: "var(--po-surface-alt)" }}
                />
                <div
                  className="h-28 w-full rounded-2xl"
                  style={{ backgroundColor: "var(--po-surface-alt)" }}
                />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div
            className="rounded-3xl border p-12 text-center space-y-3"
            style={{
              backgroundColor: "var(--po-surface)",
              borderColor: "var(--po-border)",
            }}
          >
            <BookOpen
              className="w-8 h-8 mx-auto"
              style={{ color: "var(--po-pomegranate)" }}
            />
            <p
              className="text-base font-bold"
              style={{ color: "var(--po-title)" }}
            >
              شعری با این مشخصات پیدا نشد
            </p>
            <p className="text-xs sm:text-sm" style={{ color: "var(--po-meta)" }}>
              فیلتر دسته‌بندی یا عبارت جستجو را تغییر بده تا اشعار بیشتری ببینی.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
            {filtered.map((p) => (
              <article
                key={p.id}
                className="rounded-3xl border p-6 flex flex-col justify-between gap-5 transition-all duration-300 hover:-translate-y-0.5"
                style={{
                  backgroundColor: "var(--po-surface)",
                  borderColor: "var(--po-border-strong)",
                  boxShadow: "var(--po-shadow)",
                }}
              >
                <div className="space-y-4">
                  {/* هدر کارت */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <span
                        className="inline-flex items-center gap-1 text-[11px] font-bold"
                        style={{ color: "var(--po-pomegranate)" }}
                      >
                        <Sparkles className="w-3 h-3" />
                        {CATEGORY_LABELS[p.category] || "ادبیات یلدا"}
                      </span>
                      <h2
                        className="text-base sm:text-lg font-extrabold"
                        style={{ color: "var(--po-title)" }}
                      >
                        {p.title}
                      </h2>
                    </div>

                    <span
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-bold shrink-0"
                      style={{
                        backgroundColor: "var(--po-card)",
                        borderColor: "var(--po-border)",
                        color: "var(--po-meta)",
                      }}
                    >
                      <Feather className="w-3.5 h-3.5" />
                      {p.poet}
                    </span>
                  </div>

                  {/* متن شعر داخل قاب لطیف */}
                  <div
                    className="rounded-2xl border p-4 sm:p-5"
                    style={{
                      backgroundColor: "var(--po-card)",
                      borderColor: "var(--po-border)",
                    }}
                  >
                    <p
                      className="whitespace-pre-line text-sm sm:text-[15px] leading-9 font-medium"
                      style={{ color: "var(--po-ink)" }}
                    >
                      {p.content}
                    </p>
                  </div>
                </div>

                {/* فوتر کارت: دکمه قلب لایک + دکمه کپی */}
                <div
                  className="pt-3 border-t flex items-center justify-between gap-2"
                  style={{ borderColor: "var(--po-border)" }}
                >
                  <div className="relative group inline-flex">
                    <button
                      type="button"
                      onClick={() => toggleLike(p.id)}
                      aria-disabled={!user}
                      aria-label={user ? "پسندیدن شعر" : "برای لایک ابتدا ورود یا ثبت‌نام کنید"}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border text-xs font-bold transition-all ${
                        user ? "active:scale-95 cursor-pointer" : "opacity-70 cursor-not-allowed"
                      }`}
                      style={
                        user && likedIds.includes(p.id)
                          ? {
                              backgroundColor: "rgba(168, 50, 70, 0.14)",
                              borderColor: "#A83246",
                              color: "#E11D48",
                            }
                          : {
                              backgroundColor: "var(--po-card)",
                              borderColor: "var(--po-border)",
                              color: "var(--po-subtitle)",
                            }
                      }
                    >
                      <Heart
                        className={`w-4 h-4 transition-transform ${
                          user && likedIds.includes(p.id) ? "fill-current scale-110" : ""
                        }`}
                      />
                      <span>{toPersianDigits(p.likesCount || 0)}</span>
                    </button>

                    {!user && (
                      <div
                        role="tooltip"
                        className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-200 absolute bottom-full right-0 mb-2 w-max max-w-[230px] rounded-xl border px-3 py-1.5 text-[11px] font-bold shadow-lg z-20"
                        style={{
                          backgroundColor: "var(--po-surface)",
                          borderColor: "var(--po-border-strong)",
                          color: "var(--po-title)",
                        }}
                      >
                        برای لایک کردن ابتدا ورود / ثبت‌نام کنید
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => copyPoem(p)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer"
                    style={{
                      backgroundColor: "var(--po-card)",
                      borderColor: "var(--po-border)",
                      color:
                        copiedId === p.id
                          ? "var(--po-ok-text)"
                          : "var(--po-title)",
                    }}
                  >
                    {copiedId === p.id ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>کپی شد</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>کپی متن شعر</span>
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