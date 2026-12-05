"use client";

import { useEffect, useState } from "react";
import {
  Code2,
  Flame,
  Sparkles,
  Trophy,
  BookOpen,
  GitBranch,
  CheckCircle2,
  Clock,
  Lock,
  Copy,
  Check,
  X,
  ExternalLink,
  AlertTriangle,
  ShieldCheck,
  Rocket,
  FolderGit2,
  Layers,
} from "lucide-react";
import { OtpAuthCard } from "@/components/OtpAuthCard";
import {
  YALDATON_TOPICS,
  YALDATON_GENERAL_RULES,
  YALDATON_SCHEDULE,
  YALDATON_PENALTIES,
  YALDATON_CHECKLIST,
  YALDATON_REPO_TREE,
  YALDATON_README_TEMPLATE,
  getTopicByNumber,
  type YaldatonTopic,
} from "@/lib/yaldaton-data";

interface MyEntry {
  id: string;
  topicNumber: number;
  topicLockedAt: string;
  freeTopicProposal: string | null;
  proposalApproved: boolean;
  repoUrl: string | null;
  submittedAt: string | null;
  rubricScores?: Record<string, number> | null;
  rawScore: number | null;
  multiplier: number;
  finalScore: number | null;
  status: "REGISTERED" | "SUBMITTED" | "APPROVED" | "REJECTED" | "WINNER";
  judgeNote: string | null;
}

interface ShowcaseItem {
  id: string;
  topicNumber: number;
  repoUrl: string;
  finalScore: number | null;
  multiplier: number;
  status: string;
  authorName: string;
  username: string | null;
}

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


const YALDATON_START_TIME = new Date("2026-12-16T00:00:00+03:30").getTime();
const YALDATON_DEADLINE = new Date("2026-12-23T23:59:00+03:30").getTime();

function YaldatonCountdown() {
  const [left, setLeft] = useState<{
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
    ended: boolean;
  } | null>(null);

  useEffect(() => {
    function calc() {
      const diff = YALDATON_DEADLINE - Date.now();
      if (diff <= 0) {
        setLeft({ days: 0, hours: 0, minutes: 0, seconds: 0, ended: true });
        return;
      }
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const minutes = Math.floor((diff / (1000 * 60)) % 60);
      const seconds = Math.floor((diff / 1000) % 60);
      setLeft({ days, hours, minutes, seconds, ended: false });
    }
    calc();
    const timer = setInterval(calc, 1000);
    return () => clearInterval(timer);
  }, []);

  if (!left) return null;

  const pad = (n: number) => toPersianDigits(String(n).padStart(2, "0"));

  return (
    <div
      className="lg:absolute lg:top-6 lg:left-6 z-20 mb-6 lg:mb-0 mx-auto w-fit rounded-2xl border px-4 py-3 text-center"
      style={{
        backgroundColor: "var(--yl-surface)",
        borderColor: "var(--yl-border-strong)",
        boxShadow: "var(--yl-shadow)",
      }}
    >
      <div className="flex items-center justify-center gap-1.5 text-[11px] font-bold mb-2" style={{ color: "var(--yl-pomegranate)" }}>
        <span className="w-2 h-2 rounded-full bg-current animate-pulse" />
        <span>{left.ended ? "مهلت تحویل به پایان رسید" : "تا ۲ دی • ساعت ۲۳:۵۹"}</span>
      </div>

      {!left.ended && (
        <div className="flex items-center justify-center gap-1.5" dir="ltr">
          {[
            { val: toPersianDigits(left.days), label: "روز" },
            { val: pad(left.hours), label: "ساعت" },
            { val: pad(left.minutes), label: "دقیقه" },
            { val: pad(left.seconds), label: "ثانیه" },
          ].map((u) => (
            <div
              key={u.label}
              className="min-w-[44px] rounded-xl border px-2 py-1.5"
              style={{
                backgroundColor: "var(--yl-card)",
                borderColor: "var(--yl-border)",
              }}
            >
              <div className="text-sm sm:text-base font-extrabold leading-none" style={{ color: "var(--yl-title)" }}>
                {u.val}
              </div>
              <div className="text-[10px] mt-1" style={{ color: "var(--yl-meta)" }}>
                {u.label}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function YaldatonPage() {
  const [user, setUser] = useState<{
    userId: string;
    displayName: string;
    username?: string | null;
  } | null>(null);
  const [myEntry, setMyEntry] = useState<MyEntry | null>(null);
  const [stats, setStats] = useState({ totalRegistered: 0, totalSubmitted: 0 });
  const [showcase, setShowcase] = useState<ShowcaseItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeTab, setActiveTab] = useState<
    "topics" | "rules" | "dashboard" | "showcase"
  >("topics");
  const [selectedTopicModal, setSelectedTopicModal] =
    useState<YaldatonTopic | null>(null);

  // فرم ثبت‌نام / تغییر موضوع
  const [chosenTopic, setChosenTopic] = useState<number>(1);
  const [freeProposal, setFreeProposal] = useState("");
  const [agreedRules, setAgreedRules] = useState(false);

  // فرم تحویل ریپو
  const [repoUrl, setRepoUrl] = useState("");
  const [checkedItems, setCheckedItems] = useState<boolean[]>(() =>
    YALDATON_CHECKLIST.map(() => false)
  );

  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );
  const [copiedReadme, setCopiedReadme] = useState(false);

  async function loadAll() {
    try {
      const [meRes, yRes] = await Promise.all([
        fetch("/api/auth/me", { cache: "no-store" }),
        fetch("/api/yaldaton", { cache: "no-store" }),
      ]);
      const meData = meRes.ok ? await meRes.json().catch(() => ({})) : {};
      const yData = yRes.ok ? await yRes.json().catch(() => ({})) : {};

      setUser(meData.user || null);
      setMyEntry(yData.myEntry || null);
      setStats(yData.stats || { totalRegistered: 0, totalSubmitted: 0 });
      setShowcase(yData.showcase || []);

      if (yData.myEntry) {
        setChosenTopic(yData.myEntry.topicNumber);
        setFreeProposal(yData.myEntry.freeTopicProposal || "");
        setRepoUrl(yData.myEntry.repoUrl || "");
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  const [nowTs, setNowTs] = useState<number>(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNowTs(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);
  const isBeforeStart = nowTs < YALDATON_START_TIME;

  const isTopicLocked = myEntry
    ? Boolean(myEntry.repoUrl) || new Date() > new Date(myEntry.topicLockedAt)
    : false;

  const hoursLeftToChange = myEntry
    ? Math.max(
        0,
        Math.ceil(
          (new Date(myEntry.topicLockedAt).getTime() - Date.now()) /
            (1000 * 60 * 60)
        )
      )
    : 24;

  const allChecklistChecked = checkedItems.every(Boolean);

  async function handleRegisterTopic(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setMsg(null);
    try {
      const res = await fetch("/api/yaldaton", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "register",
          topicNumber: chosenTopic,
          freeTopicProposal: chosenTopic === 8 ? freeProposal : undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "خطا در ثبت‌نام یلداتون");
      setMsg({ type: "ok", text: data.message });
      await loadAll();
    } catch (err) {
      setMsg({
        type: "err",
        text: err instanceof Error ? err.message : "خطا در ارتباط با سرور",
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmitRepo(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setMsg(null);
    try {
      const res = await fetch("/api/yaldaton", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "submit_repo",
          repoUrl,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "خطا در ثبت ریپو");
      setMsg({ type: "ok", text: data.message });
      await loadAll();
    } catch (err) {
      setMsg({
        type: "err",
        text: err instanceof Error ? err.message : "خطا در ارسال لینک ریپو",
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function copyReadmeTemplate() {
    try {
      await navigator.clipboard.writeText(YALDATON_README_TEMPLATE);
      setCopiedReadme(true);
      setTimeout(() => setCopiedReadme(false), 2200);
    } catch {
      // ignore
    }
  }

  const categoryBadgeStyle = (cat: YaldatonTopic["category"]) => {
    if (cat === "آتشین") {
      return {
        backgroundColor: "rgba(220, 38, 38, 0.14)",
        color: "#DC2626",
        borderColor: "rgba(220, 38, 38, 0.35)",
      };
    }
    if (cat === "متوسط به سخت") {
      return {
        backgroundColor: "rgba(217, 119, 6, 0.14)",
        color: "#D97706",
        borderColor: "rgba(217, 119, 6, 0.35)",
      };
    }
    if (cat === "آزاد یلدایی") {
      return {
        backgroundColor: "rgba(49, 92, 72, 0.14)",
        color: "var(--yl-green)",
        borderColor: "rgba(49, 92, 72, 0.35)",
      };
    }
    return {
      backgroundColor: "var(--yl-accent-soft)",
      color: "var(--yl-title)",
      borderColor: "var(--yl-border)",
    };
  };

  const myTopicObj = myEntry ? getTopicByNumber(myEntry.topicNumber) : null;

  return (
    <main className="yaldaton-theme min-h-[calc(100vh-5rem)] py-8 sm:py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      <style>{`
        .yaldaton-theme {
          --yl-glow: rgba(213, 173, 104, 0.24);
          --yl-badge-bg: rgba(255, 253, 249, 0.94);
          --yl-badge-border: rgba(213, 173, 104, 0.5);
          --yl-badge-text: #641E2B;
          --yl-pomegranate: #A83246;
          --yl-title: #641E2B;
          --yl-subtitle: #5E4A43;
          --yl-meta: #8A6B52;
          --yl-surface: #FFFBF3;
          --yl-surface-alt: #FAF2E3;
          --yl-card: #FFFFFF;
          --yl-border: rgba(213, 173, 104, 0.36);
          --yl-border-strong: rgba(213, 173, 104, 0.58);
          --yl-ink: #3A1E24;
          --yl-accent-soft: rgba(100, 30, 43, 0.08);
          --yl-input-bg: #FFFDF9;
          --yl-input-border: rgba(213, 173, 104, 0.45);
          --yl-shadow: 0 18px 45px -18px rgba(74, 20, 30, 0.16);
          --yl-green: #27533F;
          --yl-ok-bg: rgba(49, 92, 72, 0.12);
          --yl-ok-text: #27533F;
          --yl-err-bg: rgba(185, 28, 28, 0.1);
          --yl-err-text: #B91C1C;
          --yl-code-bg: #F6ECE0;
        }

        html.dark .yaldaton-theme {
          --yl-glow: rgba(213, 173, 104, 0.14);
          --yl-badge-bg: rgba(36, 19, 25, 0.92);
          --yl-badge-border: rgba(213, 173, 104, 0.35);
          --yl-badge-text: #F2CC8B;
          --yl-pomegranate: #E56B7F;
          --yl-title: #F8E7D2;
          --yl-subtitle: #CBB8AE;
          --yl-meta: #C5A47A;
          --yl-surface: #1C1116;
          --yl-surface-alt: #160D11;
          --yl-card: #24141A;
          --yl-border: rgba(213, 173, 104, 0.22);
          --yl-border-strong: rgba(213, 173, 104, 0.42);
          --yl-ink: #F5E8DC;
          --yl-accent-soft: rgba(213, 173, 104, 0.14);
          --yl-input-bg: #170D11;
          --yl-input-border: rgba(213, 173, 104, 0.28);
          --yl-shadow: 0 22px 55px -18px rgba(0, 0, 0, 0.65);
          --yl-green: #69C49D;
          --yl-ok-bg: rgba(105, 196, 157, 0.14);
          --yl-ok-text: #69C49D;
          --yl-err-bg: rgba(248, 113, 113, 0.14);
          --yl-err-text: #FCA5A5;
          --yl-code-bg: #130A0D;
        }

        .yaldaton-theme .yl-input {
          background-color: var(--yl-input-bg);
          border: 1px solid var(--yl-input-border);
          color: var(--yl-ink);
        }
        .yaldaton-theme .yl-input:focus {
          outline: none;
          border-color: #D5AD68;
          box-shadow: 0 0 0 3px rgba(213, 173, 104, 0.2);
        }
        .yaldaton-theme .card-vonar {
          background-color: var(--yl-card) !important;
          border-color: var(--yl-border) !important;
          color: var(--yl-ink) !important;
        }
      `}</style>

      {/* هاله نور گرم یلدایی */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[440px]"
        style={{
          background:
            "radial-gradient(ellipse 65% 55% at 50% 10%, var(--yl-glow), transparent 72%)",
        }}
      />

      {/* شمارشگر معکوس گوشه بالا سمت چپ صفحه */}
      <YaldatonCountdown />

      <div className="max-w-6xl mx-auto relative z-10 space-y-8">
        {/* ================= سرصفحه یلداتون ================= */}
        <header className="text-center max-w-3xl mx-auto space-y-4">
          <div
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border text-xs sm:text-sm font-medium shadow-sm"
            style={{
              backgroundColor: "var(--yl-badge-bg)",
              borderColor: "var(--yl-badge-border)",
              color: "var(--yl-badge-text)",
            }}
          >
            <WholePomegranateIcon className="w-4 h-4" />
            <span>هکاتون وب شب چله • ۷ روز کدنویسی انفرادی</span>
          </div>

          <h1
            className="text-3xl sm:text-4xl lg:text-[2.8rem] font-extrabold tracking-tight"
            style={{ color: "var(--yl-title)" }}
          >
            یلداتون
          </h1>
          <p
            className="text-sm sm:text-base leading-relaxed max-w-2xl mx-auto"
            style={{ color: "var(--yl-subtitle)" }}
          >
            از یک هفته پیش از شب یلدا تا پایان چالش‌ها، یکی از ۸ موضوع وب «شب چله» را انتخاب کن، از صفر بساز و با یک لینک ریپوی گیت‌هاب در رقابت شرکت کن.
          </p>

          {/* آمار خلاصه */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {[
              { label: "مدت مسابقه", val: "۷ روز" },
              { label: "موضوعات", val: "۸ چالش وب" },
              { label: "ثبت‌نام‌کنندگان", val: `${toPersianDigits(stats.totalRegistered)} نفر` },
              { label: "آثار تحویلی", val: `${toPersianDigits(stats.totalSubmitted)} پروژه` },
            ].map((s) => (
              <div
                key={s.label}
                className="px-4 py-2 rounded-2xl border text-xs sm:text-sm flex items-center gap-2"
                style={{
                  backgroundColor: "var(--yl-surface)",
                  borderColor: "var(--yl-border)",
                }}
              >
                <span style={{ color: "var(--yl-meta)" }}>{s.label}:</span>
                <strong style={{ color: "var(--yl-title)" }}>{s.val}</strong>
              </div>
            ))}
          </div>
        </header>

        {/* ================= نوار تب‌های اصلی ================= */}
        <div
          className="rounded-2xl border p-2.5 flex flex-wrap items-center justify-between gap-2"
          style={{
            backgroundColor: "var(--yl-surface)",
            borderColor: "var(--yl-border)",
            boxShadow: "var(--yl-shadow)",
          }}
        >
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: "topics", label: "۸ موضوع و بارم‌بندی", icon: <Layers className="w-4 h-4" /> },
              { id: "rules", label: "قوانین، ریپو و README", icon: <BookOpen className="w-4 h-4" /> },
              {
                id: "dashboard",
                label: myEntry ? "پنل یلداتون من" : "ثبت‌نام و تحویل پروژه",
                icon: <Rocket className="w-4 h-4" />,
              },
              { id: "showcase", label: "ویترین آثار", icon: <Trophy className="w-4 h-4" /> },
            ].map((t) => {
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id as typeof activeTab)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer"
                  style={
                    active
                      ? {
                          background:
                            "linear-gradient(270deg, #7C2233 0%, #5E1624 100%)",
                          color: "#FFF8EC",
                          boxShadow: "0 8px 20px -8px rgba(100, 30, 43, 0.55)",
                        }
                      : { color: "var(--yl-subtitle)" }
                  }
                >
                  {t.icon}
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          {myTopicObj && (
            <span
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold"
              style={{
                backgroundColor: "var(--yl-ok-bg)",
                color: "var(--yl-ok-text)",
              }}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              موضوع شما: #{toPersianDigits(myTopicObj.number)} {myTopicObj.title}
            </span>
          )}
        </div>

        {/* ================= تب ۱: ۸ موضوع و ضریب‌ها ================= */}
        {activeTab === "topics" && (
          <section className="space-y-6">
            {/* خلاصه ضریب‌ها */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { name: "متوسط (۱ تا ۳)", mult: "× ۱", max: "سقف ۱۰۰ امتیاز" },
                { name: "متوسط به سخت (۴ تا ۶)", mult: "× ۱٫۳", max: "سقف ۱۳۰ امتیاز" },
                { name: "آتشین (پروژه ۷) 🔥", mult: "× ۲", max: "سقف ۲۰۰ امتیاز" },
                { name: "آزاد یلدایی (پروژه ۸)", mult: "× ۰٫۵", max: "سقف ۵۰ امتیاز" },
              ].map((tier) => (
                <div
                  key={tier.name}
                  className="rounded-2xl border p-4 text-center space-y-1"
                  style={{
                    backgroundColor: "var(--yl-surface)",
                    borderColor: "var(--yl-border)",
                  }}
                >
                  <p className="text-xs font-bold" style={{ color: "var(--yl-meta)" }}>
                    {tier.name}
                  </p>
                  <p
                    className="text-xl font-extrabold"
                    style={{ color: "var(--yl-title)" }}
                  >
                    ضریب {tier.mult}
                  </p>
                  <p className="text-[11px]" style={{ color: "var(--yl-pomegranate)" }}>
                    {tier.max}
                  </p>
                </div>
              ))}
            </div>

            {/* کارت‌های ۸ پروژه */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {YALDATON_TOPICS.map((topic) => (
                <div
                  key={topic.number}
                  className="rounded-3xl border p-6 flex flex-col justify-between gap-4 transition-all hover:-translate-y-0.5"
                  style={{
                    backgroundColor: "var(--yl-card)",
                    borderColor:
                      topic.category === "آتشین"
                        ? "rgba(220, 38, 38, 0.45)"
                        : "var(--yl-border)",
                    boxShadow: "var(--yl-shadow)",
                  }}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border"
                        style={categoryBadgeStyle(topic.category)}
                      >
                        {topic.category === "آتشین" && <Flame className="w-3.5 h-3.5" />}
                        <span>
                          {topic.category} • ضریب ×{toPersianDigits(topic.multiplier)}
                        </span>
                      </span>

                      <span
                        className="text-xs font-extrabold"
                        style={{ color: "var(--yl-meta)" }}
                      >
                        سقف {toPersianDigits(topic.maxScore)} امتیاز
                      </span>
                    </div>

                    <h2
                      className="text-lg sm:text-xl font-extrabold"
                      style={{ color: "var(--yl-title)" }}
                    >
                      {toPersianDigits(topic.number)}. {topic.title}
                    </h2>

                    <p
                      className="text-sm leading-7"
                      style={{ color: "var(--yl-subtitle)" }}
                    >
                      {topic.idea}
                    </p>
                  </div>

                  <div
                    className="pt-4 border-t flex items-center justify-between gap-3"
                    style={{ borderColor: "var(--yl-border)" }}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedTopicModal(topic)}
                      className="text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      style={{ color: "var(--yl-pomegranate)" }}
                    >
                      <Code2 className="w-4 h-4" />
                      <span>جزئیات کامل، چالش‌ها و بارم‌بندی</span>
                    </button>

                    {!isTopicLocked && (
                      <button
                        type="button"
                        onClick={() => {
                          setChosenTopic(topic.number);
                          setActiveTab("dashboard");
                        }}
                        className="px-3.5 py-2 rounded-xl text-xs font-bold bg-gradient-to-l from-[#7C2233] to-[#5E1624] text-[#FFF8EC] cursor-pointer"
                      >
                        انتخاب موضوع
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ================= تب ۲: قوانین، ساختار ریپو، README و جریمه‌ها ================= */}
        {activeTab === "rules" && (
          <section className="space-y-6">
            {/* قوانین عمومی و برنامه ۷ روزه */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div
                className="lg:col-span-7 rounded-3xl border p-6 flex flex-col gap-4"
                style={{
                  backgroundColor: "var(--yl-surface)",
                  borderColor: "var(--yl-border)",
                }}
              >
                <h2
                  className="text-lg font-extrabold flex items-center gap-2"
                  style={{ color: "var(--yl-title)" }}
                >
                  <ShieldCheck className="w-5 h-5" style={{ color: "var(--yl-pomegranate)" }} />
                  قوانین عمومی یلداتون
                </h2>
                <ol className="space-y-2.5 text-sm leading-7 list-decimal list-inside" style={{ color: "var(--yl-ink)" }}>
                  {YALDATON_GENERAL_RULES.map((rule, idx) => (
                    <li key={idx}>{rule}</li>
                  ))}
                </ol>
              </div>

              <div
                className="lg:col-span-5 rounded-3xl border p-6 space-y-4"
                style={{
                  backgroundColor: "var(--yl-surface)",
                  borderColor: "var(--yl-border)",
                }}
              >
                <h2
                  className="text-lg font-extrabold flex items-center gap-2"
                  style={{ color: "var(--yl-title)" }}
                >
                  <Clock className="w-5 h-5" style={{ color: "var(--yl-pomegranate)" }} />
                  برنامه پیشنهادی هفته
                </h2>
                <div className="space-y-3">
                  {YALDATON_SCHEDULE.map((s) => (
                    <div
                      key={s.day}
                      className="rounded-2xl border p-3.5"
                      style={{
                        backgroundColor: "var(--yl-card)",
                        borderColor: "var(--yl-border)",
                      }}
                    >
                      <p className="text-xs font-extrabold" style={{ color: "var(--yl-pomegranate)" }}>
                        {s.day} — {s.title}
                      </p>
                      <p className="text-xs mt-1 leading-6" style={{ color: "var(--yl-subtitle)" }}>
                        {s.desc}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* ساختار ریپو و قالب آماده README */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div
                className="lg:col-span-5 rounded-3xl border p-6 space-y-4"
                style={{
                  backgroundColor: "var(--yl-surface)",
                  borderColor: "var(--yl-border)",
                }}
              >
                <h2
                  className="text-lg font-extrabold flex items-center gap-2"
                  style={{ color: "var(--yl-title)" }}
                >
                  <FolderGit2 className="w-5 h-5" style={{ color: "var(--yl-pomegranate)" }} />
                  ساختار الزامی ریپوی گیت‌هاب
                </h2>
                <pre
                  dir="ltr"
                  className="rounded-2xl p-4 text-xs leading-6 overflow-x-auto font-mono"
                  style={{
                    backgroundColor: "var(--yl-code-bg)",
                    color: "var(--yl-ink)",
                  }}
                >
                  {YALDATON_REPO_TREE}
                </pre>

                <div className="space-y-2 pt-2">
                  <h3
                    className="text-sm font-extrabold flex items-center gap-1.5"
                    style={{ color: "var(--yl-title)" }}
                  >
                    <AlertTriangle className="w-4 h-4 text-amber-500" />
                    جدول کسر امتیاز و جریمه‌ها
                  </h3>
                  <div className="space-y-1.5">
                    {YALDATON_PENALTIES.map((p) => (
                      <div
                        key={p.item}
                        className="flex items-center justify-between text-xs rounded-xl px-3 py-2 border"
                        style={{
                          backgroundColor: "var(--yl-card)",
                          borderColor: "var(--yl-border)",
                        }}
                      >
                        <span style={{ color: "var(--yl-ink)" }}>{p.item}</span>
                        <strong style={{ color: "var(--yl-err-text)" }}>{p.penalty}</strong>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div
                className="lg:col-span-7 rounded-3xl border p-6 space-y-4"
                style={{
                  backgroundColor: "var(--yl-surface)",
                  borderColor: "var(--yl-border)",
                }}
              >
                <div className="flex items-center justify-between gap-3">
                  <h2
                    className="text-lg font-extrabold"
                    style={{ color: "var(--yl-title)" }}
                  >
                    قالب آماده فایل README.md
                  </h2>
                  <button
                    type="button"
                    onClick={copyReadmeTemplate}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer"
                    style={{
                      backgroundColor: "var(--yl-card)",
                      borderColor: "var(--yl-border-strong)",
                      color: "var(--yl-title)",
                    }}
                  >
                    {copiedReadme ? (
                      <>
                        <Check className="w-4 h-4" style={{ color: "var(--yl-ok-text)" }} />
                        <span>کپی شد</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        <span>کپی قالب README</span>
                      </>
                    )}
                  </button>
                </div>

                <pre
                  dir="rtl"
                  className="rounded-2xl p-4 text-xs leading-6 overflow-x-auto max-h-[395px] overflow-y-auto whitespace-pre-wrap"
                  style={{
                    backgroundColor: "var(--yl-code-bg)",
                    color: "var(--yl-ink)",
                  }}
                >
                  {YALDATON_README_TEMPLATE}
                </pre>

                {/* دو نکته کاربردی برای تراز شدن کارت و راهنمایی سریع شرکت‌کننده‌ها */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 mt-auto">
                  <div
                    className="rounded-2xl border p-3.5 space-y-1"
                    style={{
                      backgroundColor: "var(--yl-card)",
                      borderColor: "var(--yl-border)",
                    }}
                  >
                    <p
                      className="text-xs font-extrabold flex items-center gap-1.5"
                      style={{ color: "var(--yl-pomegranate)" }}
                    >
                      <Sparkles className="w-3.5 h-3.5 shrink-0" />
                      نکته نمایش ویدیو در گیت‌هاب
                    </p>
                    <p className="text-[11px] leading-6" style={{ color: "var(--yl-subtitle)" }}>
                      می‌توانید تصویر پیش‌نمایش را به <span dir="ltr" className="font-mono">docs/demo.mp4</span> لینک کنید یا ویدیو را داخل ویرایشگر README بکشید و رها کنید؛ از Git LFS استفاده نکنید تا پخش ویدیو برای داور بدون خطا باشد.
                    </p>
                  </div>

                  <div
                    className="rounded-2xl border p-3.5 space-y-1"
                    style={{
                      backgroundColor: "var(--yl-card)",
                      borderColor: "var(--yl-border)",
                    }}
                  >
                    <p
                      className="text-xs font-extrabold flex items-center gap-1.5"
                      style={{ color: "var(--yl-pomegranate)" }}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      بررسی سریع پیش از ارسال
                    </p>
                    <p className="text-[11px] leading-6" style={{ color: "var(--yl-subtitle)" }}>
                      پیش از ثبت نهایی، یک‌بار لینک ریپو را در پنجره ناشناس (Incognito) باز کنید تا مطمئن شوید ریپو Public است و تمام اسکرین‌شات‌ها و ویدیو به‌درستی نمایش داده می‌شوند.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ================= تب ۳: ثبت‌نام، انتخاب موضوع و تحویل ریپو ================= */}
        {activeTab === "dashboard" && (
          <section>
            {loading ? (
              <div className="py-12 text-center text-sm" style={{ color: "var(--yl-meta)" }}>
                در حال بارگذاری اطلاعات...
              </div>
            ) : !user ? (
              <OtpAuthCard
                title="ورود برای ثبت‌نام در یلداتون"
                subtitle="شرکت در یلداتون به‌صورت انفرادی و با نام و نام خانوادگی و نام کاربری شما در وُنار ثبت می‌شود. ابتدا وارد حساب خود شو."
              />
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                {/* ستون راست: انتخاب/وضعیت موضوع */}
                <div
                  className="lg:col-span-6 rounded-3xl border p-6 flex flex-col gap-5 h-full"
                  style={{
                    backgroundColor: "var(--yl-surface)",
                    borderColor: "var(--yl-border-strong)",
                    boxShadow: "var(--yl-shadow)",
                  }}
                >
                  <div
                    className="pb-4 border-b flex items-center justify-between"
                    style={{ borderColor: "var(--yl-border)" }}
                  >
                    <div>
                      <h2 className="text-lg font-extrabold" style={{ color: "var(--yl-title)" }}>
                        مرحله ۱: ثبت‌نام و انتخاب موضوع
                      </h2>
                      <p className="text-xs mt-1" style={{ color: "var(--yl-meta)" }}>
                        شرکت‌کننده: <strong style={{ color: "var(--yl-title)" }}>{user.displayName}</strong>
                        {user.username ? ` (@${user.username})` : ""}
                      </p>
                    </div>
                    {isTopicLocked && (
                      <span
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold"
                        style={{
                          backgroundColor: "var(--yl-accent-soft)",
                          color: "var(--yl-title)",
                        }}
                      >
                        <Lock className="w-3.5 h-3.5" />
                        موضوع قفل شده
                      </span>
                    )}
                  </div>

                  {msg && (
                    <div
                      className="rounded-2xl px-4 py-3 text-xs sm:text-sm font-medium border"
                      style={
                        msg.type === "ok"
                          ? {
                              backgroundColor: "var(--yl-ok-bg)",
                              color: "var(--yl-ok-text)",
                              borderColor: "var(--yl-ok-text)",
                            }
                          : {
                              backgroundColor: "var(--yl-err-bg)",
                              color: "var(--yl-err-text)",
                              borderColor: "var(--yl-err-text)",
                            }
                      }
                    >
                      {msg.text}
                    </div>
                  )}

                  {myEntry && isTopicLocked && myTopicObj ? (
                    <div
                      className="flex-1 flex flex-col items-center justify-center text-center rounded-2xl border p-6 space-y-4"
                      style={{
                        backgroundColor: "var(--yl-card)",
                        borderColor: "var(--yl-border-strong)",
                      }}
                    >
                      <div
                        className="w-12 h-12 rounded-2xl flex items-center justify-center"
                        style={{
                          backgroundColor: "var(--yl-accent-soft)",
                          color: "var(--yl-pomegranate)",
                        }}
                      >
                        {myTopicObj.category === "آتشین" ? (
                          <Flame className="w-6 h-6" />
                        ) : (
                          <Code2 className="w-6 h-6" />
                        )}
                      </div>

                      <div className="space-y-1.5">
                        <p className="text-xs font-bold" style={{ color: "var(--yl-pomegranate)" }}>
                          موضوع نهایی شما در یلداتون
                        </p>
                        <h3 className="text-xl sm:text-2xl font-extrabold" style={{ color: "var(--yl-title)" }}>
                          {toPersianDigits(myTopicObj.number)}. {myTopicObj.title}
                        </h3>
                      </div>

                      <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
                        <span
                          className="px-3 py-1 rounded-full border font-semibold"
                          style={{
                            backgroundColor: "var(--yl-surface-alt)",
                            borderColor: "var(--yl-border)",
                            color: "var(--yl-subtitle)",
                          }}
                        >
                          دسته: {myTopicObj.category}
                        </span>
                        <span
                          className="px-3 py-1 rounded-full border font-bold"
                          style={{
                            backgroundColor: "var(--yl-surface-alt)",
                            borderColor: "var(--yl-border)",
                            color: "var(--yl-pomegranate)",
                          }}
                        >
                          ضریب ×{toPersianDigits(myEntry.multiplier)}
                        </span>
                        <span
                          className="px-3 py-1 rounded-full border font-bold"
                          style={{
                            backgroundColor: "var(--yl-surface-alt)",
                            borderColor: "var(--yl-border)",
                            color: "var(--yl-title)",
                          }}
                        >
                          سقف {toPersianDigits(Math.round(100 * myEntry.multiplier))} امتیاز
                        </span>
                      </div>

                      {myEntry.freeTopicProposal && (
                        <p
                          className="w-full text-xs rounded-xl p-3 border leading-6 text-right"
                          style={{
                            backgroundColor: "var(--yl-surface-alt)",
                            borderColor: "var(--yl-border)",
                            color: "var(--yl-ink)",
                          }}
                        >
                          پروپوزال شما: {myEntry.freeTopicProposal}
                        </p>
                      )}

                      <button
                        type="button"
                        onClick={() => setSelectedTopicModal(myTopicObj)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer"
                        style={{
                          backgroundColor: "var(--yl-surface-alt)",
                          borderColor: "var(--yl-border)",
                          color: "var(--yl-title)",
                        }}
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>مشاهده جزئیات و بارم موضوع</span>
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleRegisterTopic} className="space-y-4">
                      {myEntry && !isTopicLocked && (
                        <p
                          className="text-xs rounded-xl px-3.5 py-2.5 border"
                          style={{
                            backgroundColor: "var(--yl-card)",
                            borderColor: "var(--yl-border)",
                            color: "var(--yl-meta)",
                          }}
                        >
                          تا <strong>{toPersianDigits(hoursLeftToChange)} ساعت</strong> آینده می‌توانید موضوع خود را تغییر دهید؛ پس از آن موضوع قفل می‌شود.
                        </p>
                      )}

                      <div>
                        <label
                          className="block text-xs font-bold mb-2"
                          style={{ color: "var(--yl-title)" }}
                        >
                          انتخاب یکی از ۸ موضوع یلداتون
                        </label>
                        <select
                          value={chosenTopic}
                          onChange={(e) => setChosenTopic(Number(e.target.value))}
                          className="yl-input w-full rounded-xl px-4 py-3 text-sm font-medium"
                        >
                          {YALDATON_TOPICS.map((t) => (
                            <option key={t.number} value={t.number}>
                              {toPersianDigits(t.number)}. {t.title} ({t.category} — ضریب ×
                              {toPersianDigits(t.multiplier)})
                            </option>
                          ))}
                        </select>
                      </div>

                      {chosenTopic === 8 && (
                        <div>
                          <label
                            className="block text-xs font-bold mb-1.5"
                            style={{ color: "var(--yl-title)" }}
                          >
                            پروپوزال کوتاه موضوع آزاد (۱ پاراگراف — الزامی برای تأیید برگزارکننده)
                          </label>
                          <textarea
                            rows={4}
                            required
                            minLength={30}
                            maxLength={1000}
                            value={freeProposal}
                            onChange={(e) => setFreeProposal(e.target.value)}
                            placeholder="ایده پروژه خود و ارتباط روشن آن با شب یلدا را در یک پاراگراف بنویس..."
                            className="yl-input w-full rounded-xl px-4 py-3 text-sm resize-none"
                          />
                        </div>
                      )}

                      {!myEntry && (
                        <label
                          className="flex items-start gap-2.5 text-xs rounded-2xl border p-3.5 cursor-pointer"
                          style={{
                            backgroundColor: "var(--yl-card)",
                            borderColor: "var(--yl-border)",
                            color: "var(--yl-ink)",
                          }}
                        >
                          <input
                            type="checkbox"
                            required
                            checked={agreedRules}
                            onChange={(e) => setAgreedRules(e.target.checked)}
                            className="mt-0.5 h-4 w-4 accent-[#641E2B]"
                          />
                          <span className="leading-6">
                            قوانین یلداتون (انفرادی بودن، شروع از صفر، تاریخچه کامیت واقعی و تحویل از طریق یک لینک گیت‌هاب عمومی) را خوانده‌ام و می‌پذیرم.
                          </span>
                        </label>
                      )}

                      {isBeforeStart && !myEntry && (
                        <div
                          className="rounded-2xl border p-3.5 text-xs leading-7 flex items-start gap-2.5"
                          style={{
                            backgroundColor: "var(--yl-surface-alt)",
                            borderColor: "var(--yl-border-strong)",
                            color: "var(--yl-subtitle)",
                          }}
                        >
                          <Lock
                            className="w-4 h-4 shrink-0 mt-1"
                            style={{ color: "var(--yl-pomegranate)" }}
                          />
                          <span>
                            ثبت‌نام یلداتون از{" "}
                            <strong style={{ color: "var(--yl-title)" }}>
                              ۲۵ آذر ساعت ۰۰:۰۰
                            </strong>{" "}
                            آغاز می‌شود تا همه شرکت‌کنندگان در یک بازه زمانی برابر رقابت کنند. تا آن زمان می‌توانی موضوعات و قوانین را بررسی کنی؛ رأس ساعت مقرر این دکمه خودکار فعال می‌شود.
                          </span>
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={submitting || (isBeforeStart && !myEntry)}
                        className="w-full py-3.5 rounded-xl bg-gradient-to-l from-[#7C2233] to-[#5E1624] text-[#FFF8EC] font-bold text-sm shadow-md transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2"
                      >
                        {isBeforeStart && !myEntry && <Lock className="w-4 h-4" />}
                        <span>
                          {submitting
                            ? "در حال ثبت..."
                            : isBeforeStart && !myEntry
                            ? "ثبت‌نام از ۲۵ آذر ساعت ۰۰:۰۰ باز می‌شود"
                            : myEntry
                            ? "ذخیره تغییر موضوع"
                            : "ثبت‌نام نهایی در یلداتون"}
                        </span>
                      </button>
                    </form>
                  )}
                </div>

                {/* ستون چپ: مرحله ۲ — چک‌لیست و تحویل لینک گیت‌هاب */}
                <div
                  className="lg:col-span-6 rounded-3xl border p-6 flex flex-col gap-5 h-full"
                  style={{
                    backgroundColor: "var(--yl-surface)",
                    borderColor: "var(--yl-border)",
                    boxShadow: "var(--yl-shadow)",
                  }}
                >
                  <div
                    className="pb-4 border-b"
                    style={{ borderColor: "var(--yl-border)" }}
                  >
                    <h2 className="text-lg font-extrabold flex items-center gap-2" style={{ color: "var(--yl-title)" }}>
                      <GitBranch className="w-5 h-5" style={{ color: "var(--yl-pomegranate)" }} />
                      مرحله ۲: تحویل پروژه (لینک ریپوی گیت‌هاب)
                    </h2>
                    <p className="text-xs mt-1" style={{ color: "var(--yl-meta)" }}>
                      فقط یک لینک ریپوی عمومی گیت‌هاب شامل کد، اسکرین‌شات‌ها، demo.mp4 و README
                    </p>
                  </div>

                  {!myEntry ? (
                    <div
                      className="rounded-2xl border border-dashed p-8 text-center text-sm"
                      style={{
                        borderColor: "var(--yl-border-strong)",
                        color: "var(--yl-meta)",
                      }}
                    >
                      ابتدا در ستون سمت راست موضوعت را انتخاب و ثبت‌نام کن تا بخش تحویل پروژه برایت باز شود.
                    </div>
                  ) : myEntry.repoUrl && myEntry.status !== "REJECTED" ? (
                    <div
                      className="flex-1 flex flex-col items-center justify-center rounded-2xl border p-6 text-center space-y-4"
                      style={{
                        backgroundColor: "var(--yl-card)",
                        borderColor: "var(--yl-border-strong)",
                      }}
                    >
                      <div
                        className="mx-auto w-12 h-12 rounded-2xl flex items-center justify-center"
                        style={{
                          backgroundColor: "var(--yl-ok-bg)",
                          color: "var(--yl-ok-text)",
                        }}
                      >
                        <CheckCircle2 className="w-7 h-7" />
                      </div>
                      <div className="space-y-1.5">
                        <h3 className="text-base font-extrabold" style={{ color: "var(--yl-title)" }}>
                          لینک ریپوی پروژه شما ثبت و قفل شد!
                        </h3>
                        <p className="text-xs leading-6" style={{ color: "var(--yl-subtitle)" }}>
                          تغییر لینک مجاز نیست، اما تا پیش از پایان مهلت روز هفتم می‌توانید روی همین ریپو کامیت بزنید.
                        </p>
                      </div>
                      <a
                        href={myEntry.repoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        dir="ltr"
                        className="font-mono inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-bold break-all"
                        style={{
                          backgroundColor: "var(--yl-surface-alt)",
                          borderColor: "var(--yl-border)",
                          color: "var(--yl-title)",
                        }}
                      >
                        <span>{myEntry.repoUrl}</span>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                      </a>

                      {myEntry.finalScore !== null && (
                        <div
                          className="rounded-xl p-3 text-sm font-extrabold"
                          style={{
                            backgroundColor: "var(--yl-accent-soft)",
                            color: "var(--yl-title)",
                          }}
                        >
                          امتیاز نهایی داوری: {toPersianDigits(myEntry.finalScore)}
                        </div>
                      )}
                      {myEntry.judgeNote && (
                        <p className="text-xs leading-6" style={{ color: "var(--yl-meta)" }}>
                          یادداشت داور: {myEntry.judgeNote}
                        </p>
                      )}
                    </div>
                  ) : (
                    <form onSubmit={handleSubmitRepo} className="space-y-4">
                      {myEntry.status === "REJECTED" && myEntry.judgeNote && (
                        <div
                          className="rounded-2xl p-3.5 text-xs border leading-6"
                          style={{
                            backgroundColor: "var(--yl-err-bg)",
                            color: "var(--yl-err-text)",
                            borderColor: "var(--yl-err-text)",
                          }}
                        >
                          پروژه قبلی نیاز به اصلاح دارد: {myEntry.judgeNote}
                        </div>
                      )}

                      {/* چک‌لیست الزامی قبل از ارسال */}
                      <div className="space-y-2">
                        <p className="text-xs font-bold" style={{ color: "var(--yl-title)" }}>
                          چک‌لیست نهایی قبل از ارسال (همه موارد را تیک بزن):
                        </p>
                        <div className="space-y-2">
                          {YALDATON_CHECKLIST.map((item, idx) => (
                            <label
                              key={idx}
                              className="flex items-start gap-2.5 text-xs rounded-xl border px-3 py-2 cursor-pointer"
                              style={{
                                backgroundColor: "var(--yl-card)",
                                borderColor: "var(--yl-border)",
                                color: "var(--yl-ink)",
                              }}
                            >
                              <input
                                type="checkbox"
                                checked={checkedItems[idx]}
                                onChange={(e) => {
                                  const next = [...checkedItems];
                                  next[idx] = e.target.checked;
                                  setCheckedItems(next);
                                }}
                                className="mt-0.5 h-3.5 w-3.5 accent-[#641E2B]"
                              />
                              <span>{item}</span>
                            </label>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label
                          className="block text-xs font-bold mb-1.5"
                          style={{ color: "var(--yl-title)" }}
                        >
                          لینک ریپوی عمومی گیت‌هاب
                        </label>
                        <input
                          type="url"
                          dir="ltr"
                          required
                          value={repoUrl}
                          onChange={(e) => setRepoUrl(e.target.value)}
                          placeholder="https://github.com/username/yalda-hackathon-project"
                          className="yl-input w-full rounded-xl px-4 py-3 text-sm text-left"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={submitting || !allChecklistChecked || !repoUrl}
                        className="w-full py-3.5 rounded-xl bg-gradient-to-l from-[#7C2233] to-[#5E1624] text-[#FFF8EC] font-bold text-sm shadow-md cursor-pointer disabled:opacity-50"
                      >
                        {submitting ? "در حال ثبت لینک..." : "ثبت نهایی لینک ریپو"}
                      </button>
                    </form>
                  )}
                </div>

                {/* کارت سوم (تمام‌عرض پایین دو کارت): کارنامه داوری و ریز نمرات */}
                {myEntry && myTopicObj && (() => {
                  const scoresMap =
                    myEntry.rubricScores && typeof myEntry.rubricScores === "object"
                      ? myEntry.rubricScores
                      : null;
                  const isJudged = myEntry.finalScore !== null || Boolean(scoresMap);

                  return (
                    <div
                      className="lg:col-span-12 rounded-3xl border p-6 space-y-5"
                      style={{
                        backgroundColor: "var(--yl-surface)",
                        borderColor: "var(--yl-border-strong)",
                        boxShadow: "var(--yl-shadow)",
                      }}
                    >
                      <div
                        className="pb-4 border-b flex flex-wrap items-center justify-between gap-3"
                        style={{ borderColor: "var(--yl-border)" }}
                      >
                        <div>
                          <h2
                            className="text-lg font-extrabold flex items-center gap-2"
                            style={{ color: "var(--yl-title)" }}
                          >
                            <Trophy className="w-5 h-5 text-[#C99C54]" />
                            کارنامه داوری و ریز نمرات
                          </h2>
                          <p className="text-xs mt-1" style={{ color: "var(--yl-meta)" }}>
                            بر اساس معیارهای اختصاصی موضوع #{toPersianDigits(myTopicObj.number)} ({myTopicObj.title})
                          </p>
                        </div>

                        <span
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold"
                          style={
                            isJudged
                              ? {
                                  backgroundColor: "var(--yl-ok-bg)",
                                  color: "var(--yl-ok-text)",
                                }
                              : {
                                  backgroundColor: "rgba(217, 119, 6, 0.14)",
                                  color: "#D97706",
                                }
                          }
                        >
                          {isJudged ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>داوری‌شده</span>
                            </>
                          ) : (
                            <>
                              <Clock className="w-3.5 h-3.5" />
                              <span>در حال بررسی</span>
                            </>
                          )}
                        </span>
                      </div>

                      {/* جدول معیارها بخش به بخش */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {myTopicObj.rubric.map((row) => {
                          const awarded =
                            scoresMap && typeof scoresMap[row.criterion] === "number"
                              ? scoresMap[row.criterion]
                              : null;
                          const pct =
                            awarded !== null
                              ? Math.min(100, Math.max(0, (awarded / row.points) * 100))
                              : 0;

                          return (
                            <div
                              key={row.criterion}
                              className="rounded-2xl border p-4 space-y-2.5"
                              style={{
                                backgroundColor: "var(--yl-card)",
                                borderColor: "var(--yl-border)",
                              }}
                            >
                              <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
                                <span className="font-bold" style={{ color: "var(--yl-ink)" }}>
                                  {row.criterion}
                                </span>
                                {awarded !== null ? (
                                  <strong style={{ color: "var(--yl-title)" }}>
                                    {toPersianDigits(awarded)} از {toPersianDigits(row.points)}
                                  </strong>
                                ) : (
                                  <span
                                    className="text-xs font-semibold px-2.5 py-0.5 rounded-full"
                                    style={{
                                      backgroundColor: "var(--yl-accent-soft)",
                                      color: "var(--yl-meta)",
                                    }}
                                  >
                                    در حال بررسی (سقف {toPersianDigits(row.points)})
                                  </span>
                                )}
                              </div>

                              <div
                                className="h-1.5 w-full rounded-full overflow-hidden"
                                style={{ backgroundColor: "var(--yl-surface-alt)" }}
                              >
                                <div
                                  className="h-full rounded-full transition-all duration-500"
                                  style={{
                                    width: `${pct}%`,
                                    background:
                                      "linear-gradient(270deg, #D5AD68 0%, #A83246 100%)",
                                  }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* نوار مجموع نهایی */}
                      <div
                        className="rounded-2xl border p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4"
                        style={{
                          backgroundColor: "var(--yl-surface-alt)",
                          borderColor: "var(--yl-border-strong)",
                        }}
                      >
                        <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm">
                          <div>
                            <span style={{ color: "var(--yl-meta)" }}>امتیاز خام (از ۱۰۰): </span>
                            <strong style={{ color: "var(--yl-title)" }}>
                              {myEntry.rawScore !== null
                                ? toPersianDigits(myEntry.rawScore)
                                : "در حال بررسی"}
                            </strong>
                          </div>
                          <div>
                            <span style={{ color: "var(--yl-meta)" }}>ضریب موضوع: </span>
                            <strong style={{ color: "var(--yl-pomegranate)" }}>
                              ×{toPersianDigits(myEntry.multiplier)}
                            </strong>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="text-xs sm:text-sm font-bold" style={{ color: "var(--yl-meta)" }}>
                            مجموع نهایی:
                          </span>
                          <span
                            className="px-4 py-1.5 rounded-xl text-sm sm:text-base font-extrabold"
                            style={{
                              backgroundColor: "var(--yl-card)",
                              color: "var(--yl-title)",
                              border: "1px solid var(--yl-border-strong)",
                            }}
                          >
                            {myEntry.finalScore !== null
                              ? `${toPersianDigits(myEntry.finalScore)} از ${toPersianDigits(
                                  Math.round(100 * myEntry.multiplier)
                                )}`
                              : "در حال بررسی"}
                          </span>
                        </div>
                      </div>

                      {myEntry.judgeNote && (
                        <p
                          className="text-xs sm:text-sm leading-7 rounded-2xl border px-4 py-3"
                          style={{
                            backgroundColor: "var(--yl-card)",
                            borderColor: "var(--yl-border)",
                            color: "var(--yl-ink)",
                          }}
                        >
                          <strong style={{ color: "var(--yl-pomegranate)" }}>یادداشت داوران: </strong>
                          {myEntry.judgeNote}
                        </p>
                      )}
                    </div>
                  );
                })()}

              </div>
            )}
          </section>
        )}

        {/* ================= تب ۴: ویترین پروژه‌های تأییدشده و برندگان ================= */}
        {activeTab === "showcase" && (
          <section className="space-y-5">
            {showcase.length === 0 ? (
              <div
                className="rounded-3xl border p-12 text-center space-y-2"
                style={{
                  backgroundColor: "var(--yl-surface)",
                  borderColor: "var(--yl-border)",
                }}
              >
                <Trophy className="w-9 h-9 mx-auto text-[#C99C54]" />
                <p className="text-base font-bold" style={{ color: "var(--yl-title)" }}>
                  هنوز پروژه‌ای در ویترین نهایی منتشر نشده است
                </p>
                <p className="text-xs sm:text-sm" style={{ color: "var(--yl-meta)" }}>
                  پس از بررسی و داوری پروژه‌های یلداتون، آثار برگزیده و تأییدشده اینجا نمایش داده می‌شوند.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {showcase.map((item) => {
                  const topic = getTopicByNumber(item.topicNumber);
                  return (
                    <div
                      key={item.id}
                      className="rounded-3xl border p-5 flex flex-col justify-between gap-4"
                      style={{
                        backgroundColor: "var(--yl-card)",
                        borderColor:
                          item.status === "WINNER"
                            ? "#D5AD68"
                            : "var(--yl-border)",
                        boxShadow: "var(--yl-shadow)",
                      }}
                    >
                      <div className="space-y-2">
                        {item.status === "WINNER" && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#D5AD68]/20 text-[#B08346] text-xs font-extrabold">
                            <Trophy className="w-3.5 h-3.5" />
                            برگزیده یلداتون
                          </span>
                        )}
                        <h3 className="text-base font-extrabold" style={{ color: "var(--yl-title)" }}>
                          {topic ? `${toPersianDigits(topic.number)}. ${topic.title}` : `موضوع ${toPersianDigits(item.topicNumber)}`}
                        </h3>
                        <p className="text-xs" style={{ color: "var(--yl-meta)" }}>
                          توسعه‌دهنده: <strong style={{ color: "var(--yl-ink)" }}>{item.authorName}</strong>
                        </p>
                        {item.finalScore !== null && (
                          <p className="text-xs font-bold" style={{ color: "var(--yl-pomegranate)" }}>
                            امتیاز نهایی: {toPersianDigits(item.finalScore)}
                          </p>
                        )}
                      </div>

                      <a
                        href={item.repoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border text-xs font-bold"
                        style={{
                          backgroundColor: "var(--yl-surface-alt)",
                          borderColor: "var(--yl-border)",
                          color: "var(--yl-title)",
                        }}
                      >
                        <GitBranch className="w-4 h-4" />
                        <span>مشاهده ریپو در گیت‌هاب</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </div>

      {/* ================= مودال جزئیات کامل هر موضوع ================= */}
      {selectedTopicModal && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setSelectedTopicModal(null)}
        >
          <div
            className="rounded-3xl border max-w-3xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-2xl"
            style={{
              backgroundColor: "var(--yl-surface)",
              borderColor: "var(--yl-border-strong)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="shrink-0 flex items-center justify-between px-6 py-4 border-b"
              style={{ borderColor: "var(--yl-border)" }}
            >
              <div>
                <span
                  className="text-xs font-bold"
                  style={{ color: "var(--yl-pomegranate)" }}
                >
                  {selectedTopicModal.category} • ضریب ×
                  {toPersianDigits(selectedTopicModal.multiplier)} • سقف{" "}
                  {toPersianDigits(selectedTopicModal.maxScore)} امتیاز
                </span>
                <h3
                  className="text-lg sm:text-xl font-extrabold mt-0.5"
                  style={{ color: "var(--yl-title)" }}
                >
                  {toPersianDigits(selectedTopicModal.number)}.{" "}
                  {selectedTopicModal.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTopicModal(null)}
                className="p-2 rounded-xl cursor-pointer"
                style={{
                  backgroundColor: "var(--yl-accent-soft)",
                  color: "var(--yl-title)",
                }}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5 text-sm">
              <p className="leading-8" style={{ color: "var(--yl-ink)" }}>
                {selectedTopicModal.idea}
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div
                  className="rounded-2xl border p-4 space-y-2"
                  style={{
                    backgroundColor: "var(--yl-card)",
                    borderColor: "var(--yl-border)",
                  }}
                >
                  <h4 className="font-extrabold text-xs" style={{ color: "var(--yl-title)" }}>
                    ویژگی‌های الزامی (MVP)
                  </h4>
                  <ul className="space-y-1.5 text-xs leading-6 list-disc list-inside" style={{ color: "var(--yl-subtitle)" }}>
                    {selectedTopicModal.mandatoryFeatures.map((f, i) => (
                      <li key={i}>{f}</li>
                    ))}
                  </ul>
                </div>

                <div
                  className="rounded-2xl border p-4 space-y-2"
                  style={{
                    backgroundColor: "var(--yl-card)",
                    borderColor: "var(--yl-border)",
                  }}
                >
                  <h4 className="font-extrabold text-xs" style={{ color: "var(--yl-title)" }}>
                    ویژگی‌های امتیازی
                  </h4>
                  <ul className="space-y-1.5 text-xs leading-6 list-disc list-inside" style={{ color: "var(--yl-subtitle)" }}>
                    {selectedTopicModal.bonusFeatures.map((f, i) => (
                      <li key={i}>{f}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div
                  className="rounded-2xl border p-4 space-y-2"
                  style={{
                    backgroundColor: "var(--yl-card)",
                    borderColor: "var(--yl-border)",
                  }}
                >
                  <h4 className="font-extrabold text-xs" style={{ color: "var(--yl-title)" }}>
                    چالش‌های فنی اصلی
                  </h4>
                  <ul className="space-y-1.5 text-xs leading-6 list-disc list-inside" style={{ color: "var(--yl-subtitle)" }}>
                    {selectedTopicModal.challenges.map((c, i) => (
                      <li key={i}>{c}</li>
                    ))}
                  </ul>
                </div>

                <div
                  className="rounded-2xl border p-4 space-y-2"
                  style={{
                    backgroundColor: "var(--yl-card)",
                    borderColor: "var(--yl-border)",
                  }}
                >
                  <h4 className="font-extrabold text-xs" style={{ color: "var(--yl-title)" }}>
                    بارم‌بندی اختصاصی (از ۱۰۰)
                  </h4>
                  <div className="space-y-1.5">
                    {selectedTopicModal.rubric.map((r) => (
                      <div
                        key={r.criterion}
                        className="flex items-center justify-between text-xs"
                      >
                        <span style={{ color: "var(--yl-subtitle)" }}>{r.criterion}</span>
                        <strong style={{ color: "var(--yl-title)" }}>
                          {toPersianDigits(r.points)} امتیاز
                        </strong>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {selectedTopicModal.specialRules.length > 0 && (
                <div
                  className="rounded-2xl border p-4 space-y-1.5"
                  style={{
                    backgroundColor: "var(--yl-surface-alt)",
                    borderColor: "var(--yl-border-strong)",
                  }}
                >
                  <h4 className="font-extrabold text-xs" style={{ color: "var(--yl-pomegranate)" }}>
                    قوانین خاص این موضوع
                  </h4>
                  <ul className="space-y-1 text-xs leading-6 list-disc list-inside" style={{ color: "var(--yl-ink)" }}>
                    {selectedTopicModal.specialRules.map((sr, i) => (
                      <li key={i}>{sr}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div
                className="rounded-2xl p-4 text-xs leading-7 flex items-start gap-2"
                style={{
                  backgroundColor: "var(--yl-accent-soft)",
                  color: "var(--yl-title)",
                }}
              >
                <Sparkles className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  <strong>نکته برای امتیاز بیشتر:</strong> {selectedTopicModal.tip}
                </span>
              </div>
            </div>

            <div
              className="shrink-0 px-6 py-4 border-t flex items-center justify-end gap-3"
              style={{ borderColor: "var(--yl-border)" }}
            >
              <button
                type="button"
                onClick={() => setSelectedTopicModal(null)}
                className="px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer"
                style={{
                  borderColor: "var(--yl-border)",
                  color: "var(--yl-subtitle)",
                }}
              >
                بستن
              </button>
              {!isTopicLocked && (
                <button
                  type="button"
                  onClick={() => {
                    setChosenTopic(selectedTopicModal.number);
                    setSelectedTopicModal(null);
                    setActiveTab("dashboard");
                  }}
                  className="px-5 py-2 rounded-xl bg-gradient-to-l from-[#7C2233] to-[#5E1624] text-[#FFF8EC] text-xs font-bold cursor-pointer"
                >
                  انتخاب این موضوع و ثبت‌نام
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
