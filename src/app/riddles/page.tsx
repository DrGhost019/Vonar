"use client";

import { useEffect, useState } from "react";
import { HelpCircle, Trophy, Clock, CheckCircle2, XCircle, Send } from "lucide-react";
import { OtpAuthCard } from "@/components/OtpAuthCard";

interface RiddleItem {
  id: string;
  question: string;
  hint: string | null;
  points: number;
  timeLimitSec: number;
  orderIndex: number;
}

interface MyAnswer {
  riddleId: string;
  submittedText: string;
  isCorrect: boolean;
  pointsAwarded: number;
}

interface LeaderRow {
  rank: number;
  displayName: string;
  correctCount: number;
  totalPoints: number;
  isWinner: boolean;
}

export default function RiddlesPage() {
  const [user, setUser] = useState<{ userId: string; displayName: string } | null>(null);
  const [riddles, setRiddles] = useState<RiddleItem[]>([]);
  const [myAnswers, setMyAnswers] = useState<MyAnswer[]>([]);
  const [myScore, setMyScore] = useState<{ totalPoints: number; correctCount: number; answeredCount: number } | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderRow[]>([]);
  const [rules, setRules] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [isLocked, setIsLocked] = useState(false);

  const [activeRiddleId, setActiveRiddleId] = useState<string | null>(null);
  const [answerText, setAnswerText] = useState("");
  const [timeLeft, setTimeLeft] = useState<number>(60);
  const [startedAt, setStartedAt] = useState<number>(Date.now());
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  async function loadData() {
    const [meRes, rRes] = await Promise.all([fetch("/api/auth/me"), fetch("/api/riddles")]);
    const meData = await meRes.json();
    const rData = await rRes.json();
    setUser(meData.user);
    setRiddles(rData.riddles || []);
    setMyAnswers(rData.myAnswers || []);
    setMyScore(rData.myScore || null);
    setLeaderboard(rData.leaderboard || []);
    setRules(rData.contest?.rules || "");
    setIsActive(rData.contest?.isActive ?? true);
    setIsLocked(rData.contest?.isLocked ?? false);

    // Auto-select first unanswered riddle
    const answeredSet = new Set((rData.myAnswers || []).map((a: MyAnswer) => a.riddleId));
    const next = (rData.riddles || []).find((r: RiddleItem) => !answeredSet.has(r.id));
    if (next) {
      setActiveRiddleId(next.id);
      setTimeLeft(next.timeLimitSec);
      setStartedAt(Date.now());
    } else {
      setActiveRiddleId(null);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  // Countdown timer for active riddle
  useEffect(() => {
    if (!user || !activeRiddleId || !isActive || isLocked) return;
    const id = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [user, activeRiddleId, isActive, isLocked]);

  const activeRiddle = riddles.find((r) => r.id === activeRiddleId) || null;
  const answerMap = new Map(myAnswers.map((a) => [a.riddleId, a]));

  async function submitAnswer(e: React.FormEvent) {
    e.preventDefault();
    if (!activeRiddle || submitting) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const responseMs = Math.max(0, Date.now() - startedAt);
      const res = await fetch("/api/riddles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          riddleId: activeRiddle.id,
          answerText: timeLeft === 0 ? "" : answerText,
          responseMs,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "خطا در ثبت پاسخ");
      setFeedback({ ok: data.isCorrect, text: data.message });
      setAnswerText("");
      await loadData();
    } catch (err: unknown) {
      setFeedback({ ok: false, text: err instanceof Error ? err.message : "خطا" });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="text-center max-w-2xl mx-auto">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-vonar-green/10 px-3.5 py-1 text-xs font-semibold text-vonar-green">
          <HelpCircle className="h-3.5 w-3.5" /> جایزه برای بیشترین امتیاز نهایی
        </span>
        <h1 className="mt-3 text-3xl font-extrabold text-vonar-crimson">مسابقه چیستان وُنار</h1>
        <p className="mt-2 text-sm text-vonar-muted leading-7">
          فکر می‌کنی بتونی رکورد چیستان‌ها رو بزنی؟ هر پاسخ صحیح +۱۰ امتیاز داره و پاسخ‌ها بعد از
          ثبت قابل تغییر نیستن.
        </p>
      </div>

      {rules && (
        <div className="card-vonar p-4 bg-vonar-cream-deep/40 text-xs sm:text-sm leading-7 text-vonar-ink">
          <strong className="text-vonar-crimson">قوانین مسابقه: </strong>
          {rules}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left/Main: Riddle Arena */}
        <div className="lg:col-span-7 space-y-5">
          {!user ? (
            <OtpAuthCard
              title="ورود به مسابقه چیستان"
              subtitle="برای شروع مسابقه و ثبت اسمت در جدول رتبه‌بندی، شماره موبایلت رو با کد یک‌بارمصرف تأیید کن."
              onVerified={(u) => {
                setUser(u);
                loadData();
              }}
            />
          ) : (
            <>
              <div className="card-vonar p-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-vonar-muted">شرکت‌کننده</p>
                  <p className="font-bold text-vonar-ink">{user.displayName}</p>
                </div>
                <div className="flex gap-4 text-center">
                  <div className="rounded-xl bg-vonar-cream px-4 py-2">
                    <span className="block text-lg font-extrabold text-vonar-crimson">
                      {myScore?.totalPoints ?? 0}
                    </span>
                    <span className="text-[11px] text-vonar-muted">مجموع امتیاز</span>
                  </div>
                  <div className="rounded-xl bg-vonar-cream px-4 py-2">
                    <span className="block text-lg font-extrabold text-vonar-green">
                      {myScore?.correctCount ?? 0} / {riddles.length}
                    </span>
                    <span className="text-[11px] text-vonar-muted">پاسخ صحیح</span>
                  </div>
                </div>
              </div>

              {feedback && (
                <div
                  className={`rounded-2xl px-5 py-3.5 text-sm font-medium border ${
                    feedback.ok
                      ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                      : "bg-amber-50 border-amber-200 text-amber-900"
                  }`}
                >
                  {feedback.text}
                </div>
              )}

              {!isActive || isLocked ? (
                <div className="card-vonar p-8 text-center">
                  <p className="font-bold text-vonar-crimson">
                    مسابقه چیستان در حال حاضر بسته یا قفل شده است.
                  </p>
                </div>
              ) : activeRiddle ? (
                <div className="card-vonar p-6 sm:p-8 space-y-5">
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-vonar-crimson/10 px-3 py-1 text-xs font-bold text-vonar-crimson">
                      چیستان شماره {activeRiddle.orderIndex} • +{activeRiddle.points} امتیاز
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                        timeLeft <= 10
                          ? "bg-red-100 text-red-700"
                          : "bg-vonar-cream text-vonar-ink"
                      }`}
                    >
                      <Clock className="h-3.5 w-3.5" />
                      {timeLeft} ثانیه
                    </span>
                  </div>

                  <p className="text-lg font-bold leading-9 text-vonar-ink">
                    {activeRiddle.question}
                  </p>

                  {activeRiddle.hint && (
                    <p className="text-xs text-vonar-muted bg-vonar-cream/60 rounded-xl px-4 py-2">
                      راهنمایی: {activeRiddle.hint}
                    </p>
                  )}

                  <form onSubmit={submitAnswer} className="space-y-3">
                    <input
                      type="text"
                      value={answerText}
                      onChange={(e) => setAnswerText(e.target.value)}
                      disabled={timeLeft === 0 || submitting}
                      placeholder={
                        timeLeft === 0
                          ? "زمان این سؤال تمام شد — برای رفتن به سؤال بعدی ثبت کنید"
                          : "پاسخ خود را بنویسید..."
                      }
                      className="input-vonar"
                    />
                    <button type="submit" disabled={submitting} className="btn-primary w-full">
                      <Send className="h-4 w-4" />
                      {submitting ? "در حال بررسی..." : "ثبت نهایی پاسخ"}
                    </button>
                  </form>
                </div>
              ) : (
                <div className="card-vonar p-8 text-center space-y-2">
                  <Trophy className="h-12 w-12 text-vonar-gold mx-auto" />
                  <h3 className="text-xl font-extrabold text-vonar-crimson">
                    به همه چیستان‌ها پاسخ دادی!
                  </h3>
                  <p className="text-sm text-vonar-muted">
                    امتیاز نهایی تو در جدول رتبه‌بندی ثبت شده. منتظر اعلام برنده نهایی باش.
                  </p>
                </div>
              )}

              {/* Answered History */}
              {myAnswers.length > 0 && (
                <div className="card-vonar p-5">
                  <h3 className="text-sm font-bold text-vonar-ink mb-3">سابقه پاسخ‌های شما</h3>
                  <div className="space-y-2">
                    {riddles
                      .filter((r) => answerMap.has(r.id))
                      .map((r) => {
                        const ans = answerMap.get(r.id)!;
                        return (
                          <div
                            key={r.id}
                            className="flex items-center justify-between rounded-xl bg-vonar-cream/50 px-3.5 py-2 text-xs"
                          >
                            <span className="truncate max-w-[65%]">{r.question}</span>
                            <span className="flex items-center gap-1.5 font-bold shrink-0">
                              {ans.isCorrect ? (
                                <>
                                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                                  <span className="text-emerald-700">+{ans.pointsAwarded}</span>
                                </>
                              ) : (
                                <>
                                  <XCircle className="h-4 w-4 text-red-500" />
                                  <span className="text-red-600">۰</span>
                                </>
                              )}
                            </span>
                          </div>
                        );
                      })}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Right: Public Leaderboard */}
        <div className="lg:col-span-5 card-vonar p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-extrabold text-vonar-crimson flex items-center gap-2">
              <Trophy className="h-5 w-5 text-vonar-gold" /> جدول رتبه‌بندی
            </h2>
            <span className="text-[11px] text-vonar-muted">به‌روزرسانی لحظه‌ای</span>
          </div>

          {leaderboard.length === 0 ? (
            <p className="text-sm text-vonar-muted py-6 text-center">
              هنوز کسی امتیازی ثبت نکرده؛ نفر اول جدول باش!
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[#EFE3D3] text-xs text-vonar-muted">
                    <th className="py-2 text-right">رتبه</th>
                    <th className="py-2 text-right">نام</th>
                    <th className="py-2 text-center">صحیح</th>
                    <th className="py-2 text-left">امتیاز</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F5EDE1]">
                  {leaderboard.map((row) => (
                    <tr key={`${row.rank}-${row.displayName}`}>
                      <td className="py-2.5 font-bold text-vonar-crimson">
                        {row.rank === 1 ? "🥇" : row.rank === 2 ? "🥈" : row.rank === 3 ? "🥉" : row.rank}
                      </td>
                      <td className="py-2.5 font-medium text-vonar-ink">
                        {row.displayName}
                        {row.isWinner && (
                          <span className="mr-1.5 rounded-full bg-amber-100 text-amber-800 px-2 py-0.5 text-[10px] font-bold">
                            برنده
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 text-center text-vonar-muted">{row.correctCount}</td>
                      <td className="py-2.5 text-left font-extrabold text-vonar-green">
                        {row.totalPoints}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
