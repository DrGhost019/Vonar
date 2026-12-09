"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Trophy,
  ExternalLink,
  CheckCircle2,
  XCircle,
  Clock,
  Save,
  ChevronDown,
  ChevronUp,
  Search,
  GitBranch,
  Award,
  Sparkles,
} from "lucide-react";
import { getTopicByNumber } from "@/lib/yaldaton-data";

interface AdminHackathonEntry {
  id: string;
  topicNumber: number;
  freeTopicProposal: string | null;
  proposalApproved: boolean;
  repoUrl: string | null;
  submittedAt: string | null;
  rubricScores: Record<string, number> | null;
  rawScore: number | null;
  multiplier: number;
  finalScore: number | null;
  status: "REGISTERED" | "SUBMITTED" | "APPROVED" | "REJECTED" | "WINNER";
  judgeNote: string | null;
  createdAt: string;
  user: {
    displayName: string;
    username: string | null;
    email: string | null;
  };
}

interface Props {
  onToast?: (msg: string) => void;
}

const STATUS_LABELS: Record<AdminHackathonEntry["status"], string> = {
  REGISTERED: "ثبت‌نام‌شده (بدون ریپو)",
  SUBMITTED: "تحویل داده‌شده (در انتظار داوری)",
  APPROVED: "تأییدشده (نمایش در ویترین)",
  REJECTED: "ردشده (نیاز به اصلاح)",
  WINNER: "برگزیده / برنده یلداتون",
};

export function AdminYaldatonTab({ onToast }: Props) {
  const [entries, setEntries] = useState<AdminHackathonEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [search, setSearch] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);

  // وضعیت موقت فرم داوری برای کارت بازشده
  const [draftRubric, setDraftRubric] = useState<Record<string, number>>({});
  const [draftMultiplier, setDraftMultiplier] = useState<number>(1);
  const [draftStatus, setDraftStatus] =
    useState<AdminHackathonEntry["status"]>("SUBMITTED");
  const [draftNote, setDraftNote] = useState<string>("");
  const [draftProposalApproved, setDraftProposalApproved] =
    useState<boolean>(true);

  async function loadEntries() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/yaldaton", { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      setEntries(data.entries || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadEntries();
  }, []);

  function openJudgePanel(entry: AdminHackathonEntry) {
    if (expandedId === entry.id) {
      setExpandedId(null);
      return;
    }
    const topic = getTopicByNumber(entry.topicNumber);
    const initialScores: Record<string, number> = {};
    if (topic) {
      for (const r of topic.rubric) {
        initialScores[r.criterion] =
          entry.rubricScores && typeof entry.rubricScores[r.criterion] === "number"
            ? entry.rubricScores[r.criterion]
            : 0;
      }
    }
    setDraftRubric(initialScores);
    setDraftMultiplier(topic?.multiplier ?? entry.multiplier);
    setDraftStatus(entry.status);
    setDraftNote(entry.judgeNote || "");
    setDraftProposalApproved(entry.proposalApproved);
    setExpandedId(entry.id);
  }

  async function saveEvaluation(entry: AdminHackathonEntry) {
    setSavingId(entry.id);
    try {
      const rawSum = Object.values(draftRubric).reduce(
        (sum, v) => sum + (Number(v) || 0),
        0
      );

      const res = await fetch("/api/admin/yaldaton", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: entry.id,
          rubricScores: draftRubric,
          rawScore: rawSum,
          multiplier: getTopicByNumber(entry.topicNumber)?.multiplier ?? entry.multiplier,
          status: draftStatus,
          judgeNote: draftNote.trim(),
          proposalApproved: draftProposalApproved,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "خطا در ذخیره داوری");

      onToast?.(`نمرات و وضعیت ${entry.user.displayName} با موفقیت ذخیره شد.`);
      await loadEntries();
    } catch (err) {
      onToast?.(
        err instanceof Error ? err.message : "خطا در ذخیره اطلاعات داوری"
      );
    } finally {
      setSavingId(null);
    }
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return entries.filter((e) => {
      if (statusFilter !== "ALL" && e.status !== statusFilter) return false;
      if (!q) return true;
      const topic = getTopicByNumber(e.topicNumber);
      return (
        e.user.displayName.toLowerCase().includes(q) ||
        (e.user.username || "").toLowerCase().includes(q) ||
        (e.user.email || "").toLowerCase().includes(q) ||
        String(e.topicNumber).includes(q) ||
        (topic?.title || "").toLowerCase().includes(q)
      );
    });
  }, [entries, statusFilter, search]);

  const counts = useMemo(
    () => ({
      total: entries.length,
      submitted: entries.filter((e) => Boolean(e.repoUrl)).length,
      judged: entries.filter((e) => e.finalScore !== null).length,
      winners: entries.filter((e) => e.status === "WINNER").length,
    }),
    [entries]
  );

  const draftRawTotal = Object.values(draftRubric).reduce(
    (s, v) => s + (Number(v) || 0),
    0
  );
  const draftFinalTotal = Number((draftRawTotal * draftMultiplier).toFixed(2));

  return (
    <div className="space-y-6">
      {/* آمار خلاصه یلداتون */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: "کل ثبت‌نام‌کنندگان", val: counts.total },
          { label: "ریپوهای تحویلی", val: counts.submitted },
          { label: "پروژه‌های داوری‌شده", val: counts.judged },
          { label: "برگزیدگان (برنده)", val: counts.winners },
        ].map((c) => (
          <div key={c.label} className="card-vonar p-4">
            <p className="text-xs text-vonar-muted">{c.label}</p>
            <p className="text-2xl font-extrabold text-vonar-crimson mt-1">
              {c.val}
            </p>
          </div>
        ))}
      </div>

      {/* فیلتر و جستجو */}
      <div className="card-vonar p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-vonar-muted absolute right-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جستجو بر اساس نام، نام کاربری، ایمیل یا شماره موضوع..."
            className="input-vonar pr-9"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="input-vonar sm:w-56"
        >
          <option value="ALL">همه وضعیت‌ها ({entries.length})</option>
          <option value="SUBMITTED">تحویل داده‌شده (در انتظار داوری)</option>
          <option value="APPROVED">تأییدشده</option>
          <option value="WINNER">برگزیده / برنده</option>
          <option value="REJECTED">ردشده</option>
          <option value="REGISTERED">فقط ثبت‌نام‌شده</option>
        </select>
      </div>

      {/* لیست شرکت‌کنندگان و پنل داوری */}
      {loading ? (
        <div className="card-vonar p-10 text-center text-sm text-vonar-muted">
          در حال بارگذاری شرکت‌کنندگان یلداتون...
        </div>
      ) : filtered.length === 0 ? (
        <div className="card-vonar p-10 text-center text-sm text-vonar-muted">
          هیچ شرکت‌کننده‌ای با این فیلتر پیدا نشد.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((entry) => {
            const topic = getTopicByNumber(entry.topicNumber);
            const isOpen = expandedId === entry.id;

            return (
              <div
                key={entry.id}
                className="card-vonar overflow-hidden border transition-all"
              >
                {/* ردیف خلاصه شرکت‌کننده */}
                <div className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-extrabold text-sm text-vonar-ink">
                        {entry.user.displayName}
                      </span>
                      {entry.user.username && (
                        <span
                          dir="ltr"
                          className="font-mono text-xs text-vonar-muted"
                        >
                          @{entry.user.username}
                        </span>
                      )}
                      {entry.user.email && (
                        <span
                          dir="ltr"
                          className="font-mono text-[11px] rounded-full bg-vonar-cream px-2.5 py-0.5 text-vonar-muted"
                        >
                          {entry.user.email}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="rounded-lg bg-vonar-crimson/10 text-vonar-crimson font-bold px-2.5 py-1">
                        موضوع #{entry.topicNumber}:{" "}
                        {topic?.title || "نامشخص"} (×{entry.multiplier})
                      </span>

                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-bold ${
                          entry.status === "WINNER"
                            ? "bg-amber-100 text-amber-800"
                            : entry.status === "APPROVED"
                            ? "bg-emerald-100 text-emerald-800"
                            : entry.status === "REJECTED"
                            ? "bg-red-100 text-red-700"
                            : "bg-gray-100 text-gray-700"
                        }`}
                      >
                        {entry.status === "WINNER" && (
                          <Trophy className="w-3.5 h-3.5" />
                        )}
                        {entry.status === "APPROVED" && (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        )}
                        {entry.status === "REJECTED" && (
                          <XCircle className="w-3.5 h-3.5" />
                        )}
                        {(entry.status === "REGISTERED" ||
                          entry.status === "SUBMITTED") && (
                          <Clock className="w-3.5 h-3.5" />
                        )}
                        {STATUS_LABELS[entry.status]}
                      </span>

                      {entry.finalScore !== null && (
                        <span className="rounded-full bg-vonar-gold/20 text-vonar-crimson font-extrabold px-2.5 py-1">
                          امتیاز نهایی: {entry.finalScore}
                        </span>
                      )}
                    </div>

                    {entry.repoUrl ? (
                      <a
                        href={entry.repoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-xl bg-[#0d1117] hover:bg-[#161b22] border border-white/15 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition-colors mt-1"
                      >
                        <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 shrink-0" aria-hidden="true">
                          <path
                            fillRule="evenodd"
                            clipRule="evenodd"
                            d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
                          />
                        </svg>
                        <span>ورود به ریپوی کاربر</span>
                        <ExternalLink className="w-3.5 h-3.5 opacity-75" />
                      </a>
                    ) : (
                      <p className="text-xs text-vonar-muted pt-1">
                        هنوز لینک ریپوی گیت‌هاب تحویل نداده است.
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => openJudgePanel(entry)}
                    className="btn-primary text-xs shrink-0"
                  >
                    <Award className="w-4 h-4" />
                    <span>{isOpen ? "بستن پنل داوری" : "داوری و ثبت نمره"}</span>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </button>
                </div>

                {/* پنل بازشونده داوری بخش‌به‌بخش */}
                {isOpen && topic && (
                  <div className="border-t border-[#EFE3D3] bg-vonar-cream/40 p-5 space-y-5">
                    {/* اگر موضوع ۸ بود: نمایش پروپوزال و دکمه تأیید */}
                    {entry.topicNumber === 8 && entry.freeTopicProposal && (
                      <div className="rounded-2xl border border-vonar-gold/50 bg-white p-4 space-y-2">
                        <p className="text-xs font-bold text-vonar-crimson flex items-center gap-1.5">
                          <Sparkles className="w-4 h-4" />
                          پروپوزال موضوع آزاد یلدایی:
                        </p>
                        <p className="text-xs leading-7 text-vonar-ink">
                          {entry.freeTopicProposal}
                        </p>
                        <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer pt-1">
                          <input
                            type="checkbox"
                            checked={draftProposalApproved}
                            onChange={(e) =>
                              setDraftProposalApproved(e.target.checked)
                            }
                            className="h-4 w-4 accent-vonar-crimson"
                          />
                          <span>پروپوزال این شرکت‌کننده تأیید است</span>
                        </label>
                      </div>
                    )}

                    {/* ورودی نمرات به تفکیک هر معیار */}
                    <div>
                      <h4 className="text-xs font-extrabold text-vonar-crimson mb-3">
                        امتیازدهی بخش‌به‌بخش (مجموع سقف: ۱۰۰ امتیاز)
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {topic.rubric.map((r) => (
                          <div
                            key={r.criterion}
                            className="rounded-xl border p-3 flex items-center justify-between gap-3"
                            style={{
                              backgroundColor: "var(--ad-card, #ffffff)",
                              borderColor: "var(--ad-border, #E9DCCB)",
                            }}
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-bold truncate" style={{ color: "var(--ad-ink)" }}>
                                {r.criterion}
                              </p>
                              <p className="text-[11px] mt-0.5" style={{ color: "var(--ad-meta)" }}>
                                سقف {r.points} امتیاز
                              </p>
                            </div>
                            <input
                              type="number"
                              min={0}
                              max={r.points}
                              step={0.5}
                              value={draftRubric[r.criterion] ?? 0}
                              onChange={(e) => {
                                const val = Math.min(
                                  r.points,
                                  Math.max(0, Number(e.target.value) || 0)
                                );
                                setDraftRubric((prev) => ({
                                  ...prev,
                                  [r.criterion]: val,
                                }));
                              }}
                              className="ad-input w-20 shrink-0 py-1.5 px-2 text-sm font-bold text-center"
                            />
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* ضریب، وضعیت و یادداشت داور */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-bold mb-1.5">
                          ضریب پروژه (ثابت بر اساس موضوع)
                        </label>
                        <input
                          type="text"
                          readOnly
                          disabled
                          value={`×${topic.multiplier}`}
                          className="ad-input w-full px-3.5 py-2 text-sm font-bold text-center opacity-75 cursor-not-allowed"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold mb-1.5">
                          وضعیت نهایی شرکت‌کننده
                        </label>
                        <select
                          value={draftStatus}
                          onChange={(e) =>
                            setDraftStatus(
                              e.target.value as AdminHackathonEntry["status"]
                            )
                          }
                          className="input-vonar font-bold"
                        >
                          <option value="REGISTERED">ثبت‌نام‌شده</option>
                          <option value="SUBMITTED">
                            تحویل داده‌شده (در حال بررسی)
                          </option>
                          <option value="APPROVED">
                            تأییدشده (انتشار در ویترین)
                          </option>
                          <option value="REJECTED">
                            ردشده (باز شدن ارسال مجدد لینک)
                          </option>
                          <option value="WINNER">
                            برگزیده / برنده یلداتون 🏆
                          </option>
                        </select>
                      </div>

                      <div className="rounded-2xl border p-3 flex flex-col justify-center text-center" style={{ backgroundColor: "var(--ad-card, #ffffff)", borderColor: "var(--ad-border-strong, #D5AD68)" }}>
                        <span className="text-[11px] text-vonar-muted">
                          امتیاز خام: {draftRawTotal} × ضریب {draftMultiplier}
                        </span>
                        <span className="text-lg font-extrabold text-vonar-crimson mt-0.5">
                          مجموع نهایی: {draftFinalTotal}
                        </span>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold mb-1.5">
                        یادداشت داوران (در کارنامه کاربر نمایش داده می‌شود)
                      </label>
                      <textarea
                        rows={2}
                        value={draftNote}
                        onChange={(e) => setDraftNote(e.target.value)}
                        placeholder="نقاط قوت، بازخورد یا دلیل رد/تعدیل ضریب..."
                        className="input-vonar"
                      />
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="button"
                        disabled={savingId === entry.id}
                        onClick={() => saveEvaluation(entry)}
                        className="btn-green text-xs"
                      >
                        <Save className="w-4 h-4" />
                        <span>
                          {savingId === entry.id
                            ? "در حال ذخیره..."
                            : "ذخیره نمرات و وضعیت داوری"}
                        </span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
