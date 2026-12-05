"use client";

import { useEffect, useState } from "react";
import { BookOpen, Copy, Check } from "lucide-react";

interface PoemItem {
  id: string;
  title: string;
  poet: string;
  category: string;
  content: string;
}

const categoryLabels: Record<string, string> = {
  ALL: "همه اشعار",
  HAFEZ: "حافظ",
  SAADI: "سعدی",
  RUMI: "مولانا",
  WINTER_NIGHT: "زمستان و شب",
  SHORT_QUOTE: "جملات کوتاه یلدایی",
};

export default function PoetryPage() {
  const [poems, setPoems] = useState<PoemItem[]>([]);
  const [filter, setFilter] = useState("ALL");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/content?type=poems")
      .then((r) => r.json())
      .then((d) => setPoems(d.poems || []));
  }, []);

  const filtered = filter === "ALL" ? poems : poems.filter((p) => p.category === filter);

  async function copyPoem(p: PoemItem) {
    await navigator.clipboard.writeText(`${p.title}\n\n${p.content}\n— ${p.poet} (وُنار)`);
    setCopiedId(p.id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="text-center max-w-2xl mx-auto">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-vonar-crimson/10 px-3.5 py-1 text-xs font-semibold text-vonar-crimson">
          <BookOpen className="h-3.5 w-3.5" /> ادبیات شب چله
        </span>
        <h1 className="mt-3 text-3xl font-extrabold text-vonar-crimson">اشعار و ادبیات یلدا</h1>
        <p className="mt-2 text-sm text-vonar-muted">
          گزیده‌ای از اشعار حافظ، سعدی، مولانا، شعرهای زمستانی و جملات کوتاه ادبی برای شب یلدا.
        </p>
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        {Object.entries(categoryLabels).map(([key, label]) => (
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

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filtered.map((p) => (
          <div key={p.id} className="card-vonar p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-vonar-crimson">{p.title}</h2>
                <span className="rounded-full bg-vonar-cream px-2.5 py-0.5 text-[11px] font-semibold text-vonar-muted">
                  {p.poet}
                </span>
              </div>
              <p className="mt-4 whitespace-pre-line text-sm leading-8 text-vonar-ink">
                {p.content}
              </p>
            </div>
            <div className="mt-5 pt-3 border-t border-[#F3EAE0] flex justify-end">
              <button
                type="button"
                onClick={() => copyPoem(p)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-vonar-pomegranate hover:underline"
              >
                {copiedId === p.id ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" /> کپی شد
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" /> کپی متن شعر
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
