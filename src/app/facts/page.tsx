"use client";

import { useEffect, useState } from "react";
import { Lightbulb, Eye, EyeOff } from "lucide-react";

interface FactItem {
  id: string;
  title: string;
  category: string;
  content: string;
  answer: string | null;
}

const catLabels: Record<string, string> = {
  ALL: "همه موارد",
  TRADITIONAL_RIDDLE: "چیستان‌های سنتی",
  HISTORY: "دانستنی‌های تاریخی",
  CITY_CUSTOMS: "آداب و رسوم شهرها",
  CHELLEH_STORIES: "داستان‌های شب چله",
  SYMBOLS: "نمادهای یلدا",
};

export default function FactsPage() {
  const [facts, setFacts] = useState<FactItem[]>([]);
  const [filter, setFilter] = useState("ALL");
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});

  useEffect(() => {
    fetch("/api/content?type=facts")
      .then((r) => r.json())
      .then((d) => setFacts(d.facts || []));
  }, []);

  const filtered = filter === "ALL" ? facts : facts.filter((f) => f.category === filter);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="text-center max-w-2xl mx-auto">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-vonar-gold/20 px-3.5 py-1 text-xs font-semibold text-vonar-crimson">
          <Lightbulb className="h-3.5 w-3.5" /> بخش سرگرمی عمومی (جدا از مسابقه امتیازدار)
        </span>
        <h1 className="mt-3 text-3xl font-extrabold text-vonar-crimson">
          دانستنی‌ها و چیستان‌های سنتی یلدا
        </h1>
        <p className="mt-2 text-sm text-vonar-muted">
          از فلسفه انار و هندوانه تا آداب شب چله در شهرهای مختلف ایران و چیستان‌های خاطره‌انگیز.
        </p>
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        {Object.entries(catLabels).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
              filter === key
                ? "bg-vonar-crimson text-white"
                : "bg-white border border-[#E9DCCB] text-vonar-ink hover:bg-vonar-cream"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((item) => (
          <div key={item.id} className="card-vonar p-6 flex flex-col justify-between">
            <div>
              <span className="inline-block rounded-full bg-vonar-cream px-2.5 py-0.5 text-[11px] font-semibold text-vonar-pomegranate">
                {catLabels[item.category] || item.category}
              </span>
              <h2 className="mt-3 text-base font-bold text-vonar-ink">{item.title}</h2>
              <p className="mt-2 text-sm leading-7 text-vonar-muted">{item.content}</p>
            </div>

            {item.answer && (
              <div className="mt-4 pt-3 border-t border-[#F3EAE0]">
                <button
                  type="button"
                  onClick={() =>
                    setRevealed((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                  }
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-vonar-green"
                >
                  {revealed[item.id] ? (
                    <>
                      <EyeOff className="h-3.5 w-3.5" /> پنهان کردن جواب
                    </>
                  ) : (
                    <>
                      <Eye className="h-3.5 w-3.5" /> مشاهده جواب چیستان
                    </>
                  )}
                </button>
                {revealed[item.id] && (
                  <p className="mt-2 rounded-xl bg-vonar-green/10 px-3 py-2 text-sm font-bold text-vonar-green">
                    پاسخ: {item.answer}
                  </p>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
