"use client";

import { useEffect, useMemo, useState } from "react";
import { Lightbulb, Eye, EyeOff, Search, Sparkles, Heart } from "lucide-react";

interface FactItem {
  id: string;
  title: string;
  category: string;
  content: string;
  answer: string | null;
  likesCount?: number;
}

const CAT_LABELS: Record<string, string> = {
  ALL: "همه موارد",
  TRADITIONAL_RIDDLE: "چیستان‌های سنتی",
  HISTORY: "دانستنی‌های تاریخی",
  CITY_CUSTOMS: "آداب و رسوم شهرها",
  CHELLEH_STORIES: "داستان‌های شب چله",
  SYMBOLS: "نمادهای یلدا",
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

export default function FactsPage() {
  const [user, setUser] = useState<{ userId: string } | null>(null);
  const [facts, setFacts] = useState<FactItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [likingId, setLikingId] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("vonar_liked_facts");
      if (saved) setLikedIds(JSON.parse(saved));
    } catch {
      // ignore
    }
  }, []);

  async function toggleLike(factId: string) {
    if (!user || likingId === factId) return;
    const isLiked = likedIds.includes(factId);
    const action = isLiked ? "unlike" : "like";

    const nextLiked = isLiked
      ? likedIds.filter((id) => id !== factId)
      : [...likedIds, factId];
    setLikedIds(nextLiked);
    try {
      localStorage.setItem("vonar_liked_facts", JSON.stringify(nextLiked));
    } catch {
      // ignore
    }

    setFacts((prev) =>
      prev.map((item) =>
        item.id === factId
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

    setLikingId(factId);
    try {
      const res = await fetch("/api/facts/like", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ factId, action }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && typeof data.likesCount === "number") {
        setFacts((prev) =>
          prev.map((item) =>
            item.id === factId ? { ...item, likesCount: data.likesCount } : item
          )
        );
      }
    } finally {
      setLikingId(null);
    }
  }

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json().catch(() => ({})) : {}))
      .then((d: { user?: { userId: string } | null }) => setUser(d.user || null));

    fetch("/api/content?type=facts", { cache: "no-store" })
      .then((r) => (r.ok ? r.json().catch(() => ({})) : {}))
      .then((d: { facts?: FactItem[] }) => setFacts(d.facts || []))
      .finally(() => setLoading(false));
  }, []);

  const countsByCategory = useMemo(() => {
    const map: Record<string, number> = { ALL: facts.length };
    for (const f of facts) {
      map[f.category] = (map[f.category] || 0) + 1;
    }
    return map;
  }, [facts]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return facts.filter((f) => {
      if (filter !== "ALL" && f.category !== filter) return false;
      if (!q) return true;
      return (
        f.title.toLowerCase().includes(q) ||
        f.content.toLowerCase().includes(q) ||
        (f.answer || "").toLowerCase().includes(q)
      );
    });
  }, [facts, filter, search]);

  return (
    <main className="facts-theme min-h-[calc(100vh-5rem)] py-8 sm:py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      <style>{`
        .facts-theme {
          --fc-glow: rgba(213, 173, 104, 0.24);
          --fc-badge-bg: rgba(255, 253, 249, 0.94);
          --fc-badge-border: rgba(213, 173, 104, 0.5);
          --fc-badge-text: #641E2B;
          --fc-pomegranate: #A83246;
          --fc-title: #641E2B;
          --fc-subtitle: #5E4A43;
          --fc-meta: #8A6B52;
          --fc-surface: #FFFBF3;
          --fc-surface-alt: #FAF2E3;
          --fc-card: #FFFFFF;
          --fc-border: rgba(213, 173, 104, 0.36);
          --fc-border-strong: rgba(213, 173, 104, 0.58);
          --fc-ink: #3A1E24;
          --fc-accent-soft: rgba(100, 30, 43, 0.08);
          --fc-input-bg: #FFFDF9;
          --fc-input-border: rgba(213, 173, 104, 0.45);
          --fc-shadow: 0 18px 45px -18px rgba(74, 20, 30, 0.16);
          --fc-green-bg: rgba(49, 92, 72, 0.12);
          --fc-green-text: #27533F;
        }

        html.dark .facts-theme {
          --fc-glow: rgba(213, 173, 104, 0.14);
          --fc-badge-bg: rgba(36, 19, 25, 0.92);
          --fc-badge-border: rgba(213, 173, 104, 0.35);
          --fc-badge-text: #F2CC8B;
          --fc-pomegranate: #E56B7F;
          --fc-title: #F8E7D2;
          --fc-subtitle: #CBB8AE;
          --fc-meta: #C5A47A;
          --fc-surface: #1C1116;
          --fc-surface-alt: #160D11;
          --fc-card: #24141A;
          --fc-border: rgba(213, 173, 104, 0.22);
          --fc-border-strong: rgba(213, 173, 104, 0.42);
          --fc-ink: #F5E8DC;
          --fc-accent-soft: rgba(213, 173, 104, 0.14);
          --fc-input-bg: #170D11;
          --fc-input-border: rgba(213, 173, 104, 0.28);
          --fc-shadow: 0 22px 55px -18px rgba(0, 0, 0, 0.65);
          --fc-green-bg: rgba(105, 196, 157, 0.14);
          --fc-green-text: #69C49D;
        }

        .facts-theme .fc-input {
          background-color: var(--fc-input-bg);
          border: 1px solid var(--fc-input-border);
          color: var(--fc-ink);
        }
        .facts-theme .fc-input::placeholder {
          color: var(--fc-meta);
          opacity: 0.72;
        }
        .facts-theme .fc-input:focus {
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
            "radial-gradient(ellipse 65% 55% at 50% 10%, var(--fc-glow), transparent 72%)",
        }}
      />

      <div className="max-w-6xl mx-auto relative z-10 space-y-8">
        {/* ================= سرصفحه ================= */}
        <header className="text-center max-w-2xl mx-auto space-y-3">
          <div
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border text-xs sm:text-sm font-medium shadow-sm"
            style={{
              backgroundColor: "var(--fc-badge-bg)",
              borderColor: "var(--fc-badge-border)",
              color: "var(--fc-badge-text)",
            }}
          >
            <WholePomegranateIcon className="w-4 h-4" />
            <span>آیین‌ها و فرهنگ شب چله • گنجینه وُنار</span>
          </div>

          <h1
            className="text-3xl sm:text-4xl lg:text-[2.6rem] font-extrabold tracking-tight"
            style={{ color: "var(--fc-title)" }}
          >
            دانستنی‌ها و چیستان‌های سنتی یلدا
          </h1>
          <p
            className="text-sm sm:text-base leading-relaxed"
            style={{ color: "var(--fc-subtitle)" }}
          >
            از فلسفه انار و هندوانه تا آداب شب چله در شهرهای مختلف ایران و چیستان‌های خاطره‌انگیز دورهمی.
          </p>
        </header>

        {/* ================= نوار فیلتر دسته‌ها + جستجو ================= */}
        <div
          className="rounded-2xl border p-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
          style={{
            backgroundColor: "var(--fc-surface)",
            borderColor: "var(--fc-border)",
            boxShadow: "var(--fc-shadow)",
          }}
        >
          <div className="flex flex-wrap items-center gap-2">
            {Object.entries(CAT_LABELS).map(([key, label]) => {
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
                          backgroundColor: "var(--fc-card)",
                          color: "var(--fc-subtitle)",
                          border: "1px solid var(--fc-border)",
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
                            backgroundColor: "var(--fc-accent-soft)",
                            color: "var(--fc-title)",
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
              style={{ color: "var(--fc-meta)" }}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="جستجو در دانستنی‌ها..."
              className="fc-input w-full rounded-xl py-2.5 pr-10 pl-4 text-xs sm:text-sm"
            />
          </div>
        </div>

        {/* ================= شبکه کارت‌های دانستنی ================= */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="rounded-3xl border p-6 space-y-4 animate-pulse"
                style={{
                  backgroundColor: "var(--fc-surface)",
                  borderColor: "var(--fc-border)",
                }}
              >
                <div
                  className="h-5 w-1/3 rounded-full"
                  style={{ backgroundColor: "var(--fc-surface-alt)" }}
                />
                <div
                  className="h-5 w-3/4 rounded-lg"
                  style={{ backgroundColor: "var(--fc-surface-alt)" }}
                />
                <div
                  className="h-24 w-full rounded-2xl"
                  style={{ backgroundColor: "var(--fc-surface-alt)" }}
                />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div
            className="rounded-3xl border p-12 text-center space-y-3"
            style={{
              backgroundColor: "var(--fc-surface)",
              borderColor: "var(--fc-border)",
            }}
          >
            <Lightbulb
              className="w-8 h-8 mx-auto"
              style={{ color: "var(--fc-pomegranate)" }}
            />
            <p
              className="text-base font-bold"
              style={{ color: "var(--fc-title)" }}
            >
              موردی با این مشخصات پیدا نشد
            </p>
            <p className="text-xs sm:text-sm" style={{ color: "var(--fc-meta)" }}>
              دسته‌بندی یا عبارت جستجو را تغییر بده.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
            {filtered.map((item) => {
              const isRevealed = Boolean(revealed[item.id]);
              return (
                <article
                  key={item.id}
                  className="rounded-3xl border p-6 flex flex-col justify-between gap-4 transition-all duration-300 hover:-translate-y-0.5"
                  style={{
                    backgroundColor: "var(--fc-surface)",
                    borderColor: "var(--fc-border-strong)",
                    boxShadow: "var(--fc-shadow)",
                  }}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] font-bold"
                        style={{
                          backgroundColor: "var(--fc-card)",
                          borderColor: "var(--fc-border)",
                          color: "var(--fc-pomegranate)",
                        }}
                      >
                        <Sparkles className="w-3 h-3" />
                        {CAT_LABELS[item.category] || item.category}
                      </span>
                    </div>

                    <h2
                      className="text-base sm:text-lg font-extrabold leading-snug"
                      style={{ color: "var(--fc-title)" }}
                    >
                      {item.title}
                    </h2>

                    <div
                      className="rounded-2xl border p-4"
                      style={{
                        backgroundColor: "var(--fc-card)",
                        borderColor: "var(--fc-border)",
                      }}
                    >
                      <p
                        className="text-sm leading-7 whitespace-pre-line"
                        style={{ color: "var(--fc-ink)" }}
                      >
                        {item.content}
                      </p>
                    </div>
                  </div>

                  <div
                    className="pt-3 border-t space-y-2.5"
                    style={{ borderColor: "var(--fc-border)" }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="relative group inline-flex">
                        <button
                          type="button"
                          onClick={() => toggleLike(item.id)}
                          aria-disabled={!user}
                          aria-label={user ? "پسندیدن" : "برای لایک ابتدا ورود یا ثبت‌نام کنید"}
                          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border text-xs font-bold transition-all ${
                            user ? "active:scale-95 cursor-pointer" : "opacity-70 cursor-not-allowed"
                          }`}
                          style={
                            user && likedIds.includes(item.id)
                              ? {
                                  backgroundColor: "rgba(168, 50, 70, 0.14)",
                                  borderColor: "#A83246",
                                  color: "#E11D48",
                                }
                              : {
                                  backgroundColor: "var(--fc-card)",
                                  borderColor: "var(--fc-border)",
                                  color: "var(--fc-subtitle)",
                                }
                          }
                        >
                          <Heart
                            className={`w-4 h-4 transition-transform ${
                              user && likedIds.includes(item.id) ? "fill-current scale-110" : ""
                            }`}
                          />
                          <span>{toPersianDigits(item.likesCount || 0)}</span>
                        </button>

                        {!user && (
                          <div
                            role="tooltip"
                            className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-200 absolute bottom-full right-0 mb-2 w-max max-w-[230px] rounded-xl border px-3 py-1.5 text-[11px] font-bold shadow-lg z-20"
                            style={{
                              backgroundColor: "var(--fc-surface)",
                              borderColor: "var(--fc-border-strong)",
                              color: "var(--fc-title)",
                            }}
                          >
                            برای لایک کردن ابتدا ورود / ثبت‌نام کنید
                          </div>
                        )}
                      </div>

                      {item.answer && (
                        <button
                          type="button"
                          onClick={() =>
                            setRevealed((prev) => ({
                              ...prev,
                              [item.id]: !prev[item.id],
                            }))
                          }
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer"
                          style={{
                            backgroundColor: "var(--fc-card)",
                            borderColor: "var(--fc-border)",
                            color: "var(--fc-green-text)",
                          }}
                        >
                          {isRevealed ? (
                            <>
                              <EyeOff className="h-3.5 w-3.5" />
                              <span>پنهان کردن جواب</span>
                            </>
                          ) : (
                            <>
                              <Eye className="h-3.5 w-3.5" />
                              <span>مشاهده جواب چیستان</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>

                    {item.answer && isRevealed && (
                      <div
                        className="rounded-xl px-3.5 py-2.5 text-sm font-extrabold"
                        style={{
                          backgroundColor: "var(--fc-green-bg)",
                          color: "var(--fc-green-text)",
                        }}
                      >
                        پاسخ: {item.answer}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}