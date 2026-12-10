"use client";

import { useEffect, useRef, useState } from "react";
import { io, Socket } from "socket.io-client";
import {
  Users,
  PlusCircle,
  LogIn,
  Play,
  LogOut,
  Copy,
  Check,
  Clock,
  Trophy,
  RotateCcw,
  Crown,
  Wifi,
  WifiOff,
  Flag,
  Hand,
} from "lucide-react";
import { OtpAuthCard } from "@/components/OtpAuthCard";

interface Player {
  id: string;
  displayName: string;
  isHost: boolean;
  isOnline: boolean;
  totalScore: number;
  submittedCurrentRound: boolean;
}

interface RoundPlayerResult {
  playerId: string;
  displayName: string;
  roundScore: number;
  totalScore: number;
  details: Record<string, { text: string; score: number }>;
}

interface FinalStanding {
  playerId: string;
  displayName: string;
  totalScore: number;
  roundScores: Array<{ roundNumber: number; letter: string; score: number }>;
}

interface RoomState {
  code: string;
  status: "WAITING" | "PICKING_LETTER" | "PLAYING" | "SCORING" | "FINISHED";
  hostPlayerId: string;
  maxPlayers: number;
  totalRounds: number;
  roundDurationSec: number;
  categories: string[];
  currentRound: number;
  currentLetter: string | null;
  letterPickerId: string | null;
  letterPickerName: string | null;
  letterChoices: string[];
  letterPickEndsAt: number | null;
  roundEndsAt: number | null;
  stoppedByName: string | null;
  players: Player[];
  roundHistory?: Array<{
    roundNumber: number;
    letter: string;
    scores: Record<string, number>;
  }>;
  finalStandings?: FinalStanding[] | null;
  lastRoundResult: {
    roundNumber: number;
    letter: string;
    results: RoundPlayerResult[];
  } | null;
}

const SCORE_OPTIONS = [0, 5, 10, 20] as const;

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

export default function GamePage() {
  const socketRef = useRef<Socket | null>(null);
  const [user, setUser] = useState<{ userId: string; displayName: string } | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [connected, setConnected] = useState(false);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [room, setRoom] = useState<RoomState | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  // فرم لابی
  const [joinCode, setJoinCode] = useState("");
  const [totalRounds, setTotalRounds] = useState(9);
  const [roundDurationSec, setRoundDurationSec] = useState(90);

  // وضعیت بازی
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [pickSecondsLeft, setPickSecondsLeft] = useState(10);

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json().catch(() => ({})) : {}))
      .then((d: { user?: { userId: string; displayName: string } | null }) =>
        setUser(d.user || null)
      )
      .finally(() => setAuthLoading(false));
  }, []);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    let s: Socket | null = null;

    (async () => {
      try {
        const res = await fetch("/api/game/token", { cache: "no-store" });
        if (!res.ok || cancelled) return;
        const { token } = await res.json();
        if (!token || cancelled) return;

        const socketUrl =
          process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:3001";
        s = io(socketUrl, {
          auth: { token },
          transports: ["websocket", "polling"],
        });
        socketRef.current = s;

        s.on("connect", () => setConnected(true));
        s.on("disconnect", () => setConnected(false));
        s.on("connect_error", (err) => {
          setConnected(false);
          setNotice(err?.message && /[آ-ی]/.test(err.message) ? err.message : "خطا در اتصال به سرور بازی؛ لطفاً صفحه را رفرش کنید.");
        });
        s.on("room:state", (state: RoomState) => {
          setRoom((prev) => {
            if (!prev || prev.currentRound !== state.currentRound || prev.status !== state.status) {
              if (state.status === "PLAYING" && prev?.status !== "PLAYING") {
                setAnswers({});
              }
            }
            return state;
          });
        });
        s.on("room:notice", (data: { message: string }) => {
          setNotice(data.message);
          setTimeout(() => setNotice(null), 5000);
        });
      } catch {
        setConnected(false);
      }
    })();

    return () => {
      cancelled = true;
      s?.disconnect();
    };
  }, [user]);

  // تایمر ۱۰ ثانیه‌ای انتخاب حرف
  useEffect(() => {
    if (!room || room.status !== "PICKING_LETTER" || !room.letterPickEndsAt) return;
    const tick = () => {
      const rem = Math.max(
        0,
        Math.ceil((room.letterPickEndsAt! - Date.now()) / 1000)
      );
      setPickSecondsLeft(rem);
    };
    tick();
    const id = setInterval(tick, 300);
    return () => clearInterval(id);
  }, [room]);

  // تایمر دور بازی
  useEffect(() => {
    if (!room || room.status !== "PLAYING" || !room.roundEndsAt) return;
    const tick = () => {
      const rem = Math.max(0, Math.ceil((room.roundEndsAt! - Date.now()) / 1000));
      setSecondsLeft(rem);
    };
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [room]);

  // همگام‌سازی زنده پاسخ‌های تایپ‌شده با سرور
  useEffect(() => {
    if (!room || room.status !== "PLAYING") return;
    const t = setTimeout(() => {
      socketRef.current?.emit("game:draft-answers", { answers });
    }, 250);
    return () => clearTimeout(t);
  }, [answers, room]);

  const isHost = Boolean(room && playerId && room.hostPlayerId === playerId);
  const isMyTurnToPick = Boolean(
    room && playerId && room.letterPickerId === playerId
  );

  function createRoom(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setError(null);
    socketRef.current?.emit(
      "room:create",
      { displayName: user.displayName, totalRounds, roundDurationSec },
      (res: {
        ok?: boolean;
        error?: string;
        playerId?: string;
        room?: RoomState;
      }) => {
        if (res.error) setError(res.error);
        else if (res.room) {
          setPlayerId(res.playerId || null);
          setRoom(res.room);
        }
      }
    );
  }

  function joinRoom(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setError(null);
    socketRef.current?.emit(
      "room:join",
      { displayName: user.displayName, code: joinCode.trim().toUpperCase() },
      (res: {
        ok?: boolean;
        error?: string;
        playerId?: string;
        room?: RoomState;
      }) => {
        if (res.error) setError(res.error);
        else if (res.room) {
          setPlayerId(res.playerId || null);
          setRoom(res.room);
        }
      }
    );
  }

  function startGame() {
    setError(null);
    socketRef.current?.emit("game:start", {}, (res: { error?: string }) => {
      if (res?.error) setError(res.error);
    });
  }

  function pickLetter(letter: string) {
    socketRef.current?.emit(
      "game:pick-letter",
      { letter },
      (res: { error?: string }) => {
        if (res?.error) setError(res.error);
      }
    );
  }

  function stopRoundForAll(e: React.FormEvent) {
    e.preventDefault();
    socketRef.current?.emit(
      "game:submit",
      { answers },
      (res: { error?: string }) => {
        if (res?.error) setError(res.error);
      }
    );
  }

  function setManualScore(
    targetPlayerId: string,
    category: string,
    score: number
  ) {
    socketRef.current?.emit(
      "game:set-score",
      { targetPlayerId, category, score },
      (res: { error?: string }) => {
        if (res?.error) setError(res.error);
      }
    );
  }

  function nextRound() {
    socketRef.current?.emit("game:next-round", {}, (res: { error?: string }) => {
      if (res?.error) setError(res.error);
    });
  }

  function restartGame() {
    socketRef.current?.emit("game:restart", {}, () => {});
  }

  function leaveRoom() {
    socketRef.current?.emit("room:leave");
    setRoom(null);
    setPlayerId(null);
  }

  async function copyRoomCode() {
    if (!room) return;
    await navigator.clipboard.writeText(room.code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  }

  return (
    <main className="game-theme min-h-[calc(100vh-5rem)] py-8 sm:py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      <style>{`
        .game-theme {
          --gm-glow: rgba(213, 173, 104, 0.24);
          --gm-badge-bg: rgba(255, 253, 249, 0.94);
          --gm-badge-border: rgba(213, 173, 104, 0.5);
          --gm-badge-text: #641E2B;
          --gm-pomegranate: #A83246;
          --gm-title: #641E2B;
          --gm-subtitle: #5E4A43;
          --gm-meta: #8A6B52;
          --gm-surface: #FFFBF3;
          --gm-surface-alt: #FAF2E3;
          --gm-card: #FFFFFF;
          --gm-border: rgba(213, 173, 104, 0.36);
          --gm-border-strong: rgba(213, 173, 104, 0.58);
          --gm-ink: #3A1E24;
          --gm-accent-soft: rgba(100, 30, 43, 0.08);
          --gm-input-bg: #FFFDF9;
          --gm-input-border: rgba(213, 173, 104, 0.45);
          --gm-shadow: 0 18px 45px -18px rgba(74, 20, 30, 0.16);
          --gm-green: #27533F;
          --gm-ok-bg: rgba(49, 92, 72, 0.12);
          --gm-ok-text: #27533F;
          --gm-err-bg: rgba(185, 28, 28, 0.1);
          --gm-err-text: #B91C1C;
          --gm-warn-bg: rgba(217, 119, 6, 0.14);
          --gm-warn-text: #B45309;
        }

        html.dark .game-theme {
          --gm-glow: rgba(213, 173, 104, 0.14);
          --gm-badge-bg: rgba(36, 19, 25, 0.92);
          --gm-badge-border: rgba(213, 173, 104, 0.35);
          --gm-badge-text: #F2CC8B;
          --gm-pomegranate: #E56B7F;
          --gm-title: #F8E7D2;
          --gm-subtitle: #CBB8AE;
          --gm-meta: #C5A47A;
          --gm-surface: #1C1116;
          --gm-surface-alt: #160D11;
          --gm-card: #24141A;
          --gm-border: rgba(213, 173, 104, 0.22);
          --gm-border-strong: rgba(213, 173, 104, 0.42);
          --gm-ink: #F5E8DC;
          --gm-accent-soft: rgba(213, 173, 104, 0.14);
          --gm-input-bg: #170D11;
          --gm-input-border: rgba(213, 173, 104, 0.28);
          --gm-shadow: 0 22px 55px -18px rgba(0, 0, 0, 0.65);
          --gm-green: #69C49D;
          --gm-ok-bg: rgba(105, 196, 157, 0.14);
          --gm-ok-text: #69C49D;
          --gm-err-bg: rgba(248, 113, 113, 0.14);
          --gm-err-text: #FCA5A5;
          --gm-warn-bg: rgba(242, 204, 139, 0.14);
          --gm-warn-text: #F2CC8B;
        }

        .game-theme .gm-input {
          background-color: var(--gm-input-bg);
          border: 1px solid var(--gm-input-border);
          color: var(--gm-ink);
        }
        .game-theme .gm-input::placeholder {
          color: var(--gm-meta);
          opacity: 0.7;
        }
        .game-theme .gm-input:focus {
          outline: none;
          border-color: #D5AD68;
          box-shadow: 0 0 0 3px rgba(213, 173, 104, 0.2);
        }
        .game-theme .card-vonar {
          background-color: var(--gm-card) !important;
          border-color: var(--gm-border) !important;
          color: var(--gm-ink) !important;
          box-shadow: var(--gm-shadow) !important;
        }
      `}</style>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[420px]"
        style={{
          background:
            "radial-gradient(ellipse 65% 55% at 50% 10%, var(--gm-glow), transparent 72%)",
        }}
      />

      <div className="max-w-6xl mx-auto relative z-10 space-y-8">
        <header className="text-center max-w-2xl mx-auto space-y-3">
          <div
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border text-xs sm:text-sm font-medium shadow-sm"
            style={{
              backgroundColor: "var(--gm-badge-bg)",
              borderColor: "var(--gm-badge-border)",
              color: "var(--gm-badge-text)",
            }}
          >
            <WholePomegranateIcon className="w-4 h-4" />
            <span>دورهمی شب یلدا • ۲ تا ۱۰ بازیکن • لحظه‌ای</span>
          </div>

          <h1
            className="text-3xl sm:text-4xl lg:text-[2.6rem] font-extrabold tracking-tight"
            style={{ color: "var(--gm-title)" }}
          >
            بازی آنلاین اسم و فامیل
          </h1>
          <p
            className="text-sm sm:text-base leading-relaxed"
            style={{ color: "var(--gm-subtitle)" }}
          >
            هر دور به نوبت یکی از بازیکنان از بین ۴ حرف تصادفی انتخاب می‌کند، اولین نفری که دکمه پایان را بزند دور برای همه تمام می‌شود و امتیاز هر خانه را دستی (۰، ۵، ۱۰، ۲۰) می‌دهید.
          </p>

          <div className="pt-1 flex justify-center">
            <span
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border"
              style={
                connected
                  ? {
                      backgroundColor: "var(--gm-ok-bg)",
                      color: "var(--gm-ok-text)",
                      borderColor: "var(--gm-border)",
                    }
                  : {
                      backgroundColor: "var(--gm-err-bg)",
                      color: "var(--gm-err-text)",
                      borderColor: "var(--gm-border)",
                    }
              }
            >
              {connected ? (
                <Wifi className="w-3.5 h-3.5" />
              ) : (
                <WifiOff className="w-3.5 h-3.5" />
              )}
              <span>
                {connected
                  ? "متصل به سرور زنده بازی"
                  : "در حال اتصال به سرور بازی..."}
              </span>
            </span>
          </div>
        </header>

        {error && (
          <div
            className="max-w-2xl mx-auto rounded-2xl border px-5 py-3.5 text-center text-sm font-medium"
            style={{
              backgroundColor: "var(--gm-err-bg)",
              borderColor: "var(--gm-err-text)",
              color: "var(--gm-err-text)",
            }}
          >
            {error}
          </div>
        )}
        {notice && (
          <div
            className="max-w-2xl mx-auto rounded-2xl border px-5 py-3.5 text-center text-sm font-medium"
            style={{
              backgroundColor: "var(--gm-warn-bg)",
              borderColor: "var(--gm-border-strong)",
              color: "var(--gm-warn-text)",
            }}
          >
            {notice}
          </div>
        )}

        {authLoading ? (
          <div
            className="py-12 text-center text-sm"
            style={{ color: "var(--gm-meta)" }}
          >
            در حال آماده‌سازی میز بازی...
          </div>
        ) : !user ? (
          <OtpAuthCard
            title="ورود برای بازی اسم و فامیل"
            subtitle="برای ساخت اتاق خصوصی یا پیوستن به اتاق دوستانت، ابتدا وارد حساب کاربری وُنار شو یا ثبت‌نام کن."
          />
        ) : !room ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto items-stretch">
            <form
              onSubmit={createRoom}
              className="rounded-3xl border p-6 sm:p-7 flex flex-col justify-between gap-5 h-full"
              style={{
                backgroundColor: "var(--gm-surface)",
                borderColor: "var(--gm-border-strong)",
                boxShadow: "var(--gm-shadow)",
              }}
            >
              <div className="space-y-4">
                <div
                  className="pb-4 border-b"
                  style={{ borderColor: "var(--gm-border)" }}
                >
                  <h2
                    className="text-lg font-extrabold flex items-center gap-2"
                    style={{ color: "var(--gm-title)" }}
                  >
                    <PlusCircle
                      className="h-5 w-5"
                      style={{ color: "var(--gm-pomegranate)" }}
                    />
                    ساخت اتاق خصوصی جدید
                  </h2>
                </div>

                <div
                  className="rounded-2xl border px-4 py-3 text-xs flex items-center justify-between"
                  style={{
                    backgroundColor: "var(--gm-card)",
                    borderColor: "var(--gm-border)",
                  }}
                >
                  <span style={{ color: "var(--gm-meta)" }}>نام بازیکن:</span>
                  <strong style={{ color: "var(--gm-title)" }}>
                    {user.displayName}
                  </strong>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      className="block text-xs font-bold mb-1.5"
                      style={{ color: "var(--gm-title)" }}
                    >
                      تعداد دور بازی
                    </label>
                    <select
                      value={totalRounds}
                      onChange={(e) => setTotalRounds(Number(e.target.value))}
                      className="gm-input w-full rounded-xl px-3 py-2.5 text-sm font-medium"
                    >
                      {[3, 5, 7, 9, 10].map((n) => (
                        <option key={n} value={n}>
                          {toPersianDigits(n)} دور
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      className="block text-xs font-bold mb-1.5"
                      style={{ color: "var(--gm-title)" }}
                    >
                      سقف زمان هر دور
                    </label>
                    <select
                      value={roundDurationSec}
                      onChange={(e) =>
                        setRoundDurationSec(Number(e.target.value))
                      }
                      className="gm-input w-full rounded-xl px-3 py-2.5 text-sm font-medium"
                    >
                      <option value={60}>۶۰ ثانیه</option>
                      <option value={90}>۹۰ ثانیه</option>
                      <option value={120}>۱۲۰ ثانیه</option>
                    </select>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={!connected}
                className="w-full py-3.5 rounded-xl bg-gradient-to-l from-[#7C2233] to-[#5E1624] text-[#FFF8EC] font-bold text-sm shadow-md disabled:opacity-50 cursor-pointer"
              >
                ساخت اتاق و دریافت کد دعوت
              </button>
            </form>

            <form
              onSubmit={joinRoom}
              className="rounded-3xl border p-6 sm:p-7 flex flex-col justify-between gap-5 h-full"
              style={{
                backgroundColor: "var(--gm-surface)",
                borderColor: "var(--gm-border)",
                boxShadow: "var(--gm-shadow)",
              }}
            >
              <div className="space-y-4">
                <div
                  className="pb-4 border-b"
                  style={{ borderColor: "var(--gm-border)" }}
                >
                  <h2
                    className="text-lg font-extrabold flex items-center gap-2"
                    style={{ color: "var(--gm-title)" }}
                  >
                    <LogIn
                      className="h-5 w-5"
                      style={{ color: "var(--gm-green)" }}
                    />
                    ورود با کد اتاق
                  </h2>
                </div>

                <div
                  className="rounded-2xl border px-4 py-3 text-xs flex items-center justify-between"
                  style={{
                    backgroundColor: "var(--gm-card)",
                    borderColor: "var(--gm-border)",
                  }}
                >
                  <span style={{ color: "var(--gm-meta)" }}>نام بازیکن:</span>
                  <strong style={{ color: "var(--gm-title)" }}>
                    {user.displayName}
                  </strong>
                </div>

                <div>
                  <label
                    className="block text-xs font-bold mb-1.5"
                    style={{ color: "var(--gm-title)" }}
                  >
                    کد ۶ کاراکتری اتاق
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    required
                    maxLength={6}
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    placeholder="AB12CD"
                    className="gm-input font-mono w-full rounded-xl px-4 py-2.5 text-center uppercase tracking-[0.35em] font-extrabold text-base"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={!connected || joinCode.trim().length < 4}
                className="w-full py-3.5 rounded-xl bg-gradient-to-l from-[#315C48] to-[#234435] text-[#FFF8EC] font-bold text-sm shadow-md disabled:opacity-50 cursor-pointer"
              >
                ورود به اتاق دوستان
              </button>
            </form>
          </div>
        ) : (
          <div className="space-y-6">
            {/* هدر اتاق */}
            <div
              className="rounded-3xl border p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4"
              style={{
                backgroundColor: "var(--gm-surface)",
                borderColor: "var(--gm-border-strong)",
                boxShadow: "var(--gm-shadow)",
              }}
            >
              <div className="flex flex-wrap items-center gap-3">
                <div className="rounded-2xl bg-gradient-to-l from-[#7C2233] to-[#5E1624] text-white px-4 py-2 text-center shadow-sm">
                  <span className="block text-[10px] text-[#F2CC8B]">
                    کد دعوت اتاق
                  </span>
                  <span className="font-mono text-lg font-extrabold tracking-[0.25em]">
                    {room.code}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={copyRoomCode}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border text-xs font-bold cursor-pointer"
                  style={{
                    backgroundColor: "var(--gm-card)",
                    borderColor: "var(--gm-border)",
                    color: "var(--gm-title)",
                  }}
                >
                  {copiedCode ? (
                    <Check
                      className="h-4 w-4"
                      style={{ color: "var(--gm-ok-text)" }}
                    />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                  <span>{copiedCode ? "کپی شد" : "کپی کد دعوت"}</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <span
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-bold"
                  style={{
                    backgroundColor: "var(--gm-card)",
                    borderColor: "var(--gm-border)",
                    color: "var(--gm-subtitle)",
                  }}
                >
                  <Users className="w-3.5 h-3.5" />
                  دور {toPersianDigits(room.currentRound)} از{" "}
                  {toPersianDigits(room.totalRounds)} •{" "}
                  {toPersianDigits(room.players.length)}/
                  {toPersianDigits(room.maxPlayers)} بازیکن
                </span>

                <button
                  type="button"
                  onClick={leaveRoom}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer"
                  style={{
                    backgroundColor: "var(--gm-err-bg)",
                    borderColor: "var(--gm-err-text)",
                    color: "var(--gm-err-text)",
                  }}
                >
                  <LogOut className="h-4 w-4" />
                  <span>خروج از اتاق</span>
                </button>
              </div>
            </div>

            {/* نوار بازیکنان */}
            <div className="flex flex-wrap gap-2.5">
              {room.players.map((p) => (
                <div
                  key={p.id}
                  className={`rounded-2xl border px-3.5 py-2 text-xs flex items-center gap-2 ${
                    p.isOnline ? "opacity-100" : "opacity-50"
                  }`}
                  style={{
                    backgroundColor: "var(--gm-card)",
                    borderColor: p.isHost
                      ? "var(--gm-border-strong)"
                      : "var(--gm-border)",
                  }}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      p.isOnline ? "bg-emerald-500" : "bg-gray-400"
                    }`}
                  />
                  <span
                    className="font-bold"
                    style={{ color: "var(--gm-ink)" }}
                  >
                    {p.displayName}
                  </span>
                  {p.isHost && <Crown className="w-3.5 h-3.5 text-[#D5AD68]" />}
                  <span
                    className="rounded-lg px-2 py-0.5 font-extrabold"
                    style={{
                      backgroundColor: "var(--gm-accent-soft)",
                      color: "var(--gm-title)",
                    }}
                  >
                    {toPersianDigits(p.totalScore)}
                  </span>
                </div>
              ))}
            </div>

            {/* ================= ۱. لابی انتظار ================= */}
            {room.status === "WAITING" && (
              <div
                className="rounded-3xl border p-8 sm:p-10 text-center space-y-5"
                style={{
                  backgroundColor: "var(--gm-surface)",
                  borderColor: "var(--gm-border-strong)",
                  boxShadow: "var(--gm-shadow)",
                }}
              >
                <div
                  className="mx-auto w-14 h-14 rounded-2xl flex items-center justify-center"
                  style={{
                    backgroundColor: "var(--gm-accent-soft)",
                    color: "var(--gm-pomegranate)",
                  }}
                >
                  <Users className="w-7 h-7" />
                </div>

                <div className="space-y-2">
                  <h2
                    className="text-xl sm:text-2xl font-extrabold"
                    style={{ color: "var(--gm-title)" }}
                  >
                    منتظر پیوستن دوستان به میز بازی...
                  </h2>
                  <p
                    className="text-sm max-w-md mx-auto leading-7"
                    style={{ color: "var(--gm-subtitle)" }}
                  >
                    کد{" "}
                    <strong
                      className="font-mono px-2 py-0.5 rounded-lg"
                      style={{
                        backgroundColor: "var(--gm-accent-soft)",
                        color: "var(--gm-title)",
                      }}
                    >
                      {room.code}
                    </strong>{" "}
                    را برای دوستانت بفرست. با حضور حداقل ۲ بازیکن، میزبان می‌تواند بازی را شروع کند.
                  </p>
                </div>

                {isHost ? (
                  <button
                    type="button"
                    onClick={startGame}
                    disabled={
                      room.players.filter((p) => p.isOnline).length < 2
                    }
                    className="inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl bg-gradient-to-l from-[#7C2233] to-[#5E1624] text-[#FFF8EC] font-bold text-sm shadow-md disabled:opacity-50 cursor-pointer"
                  >
                    <Play className="h-4 w-4" />
                    <span>شروع بازی</span>
                  </button>
                ) : (
                  <p
                    className="text-xs font-bold"
                    style={{ color: "var(--gm-pomegranate)" }}
                  >
                    منتظر شروع بازی توسط میزبان اتاق هستیم...
                  </p>
                )}
              </div>
            )}

            {/* ================= ۲. مرحله انتخاب حرف نوبتی ================= */}
            {room.status === "PICKING_LETTER" && (
              <div
                className="rounded-3xl border p-8 sm:p-10 text-center space-y-6"
                style={{
                  backgroundColor: "var(--gm-surface)",
                  borderColor: "var(--gm-border-strong)",
                  boxShadow: "var(--gm-shadow)",
                }}
              >
                <div className="flex flex-col items-center gap-3">
                  <div
                    className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border text-xs font-extrabold"
                    style={{
                      backgroundColor: "var(--gm-warn-bg)",
                      borderColor: "var(--gm-border-strong)",
                      color: "var(--gm-warn-text)",
                    }}
                  >
                    <Clock className="w-4 h-4" />
                    <span>
                      {toPersianDigits(pickSecondsLeft)} ثانیه تا انتخاب خودکار
                    </span>
                  </div>

                  <h2
                    className="text-xl sm:text-2xl font-extrabold"
                    style={{ color: "var(--gm-title)" }}
                  >
                    {isMyTurnToPick
                      ? "نوبت توست! یکی از این ۴ حرف را انتخاب کن"
                      : `نوبت «${room.letterPickerName}» برای انتخاب حرف این دور است...`}
                  </h2>
                  <p
                    className="text-xs sm:text-sm"
                    style={{ color: "var(--gm-subtitle)" }}
                  >
                    {isMyTurnToPick
                      ? "اگر ظرف ۱۰ ثانیه انتخاب نکنی، سایت خودش یکی از این ۴ حرف را تصادفی انتخاب می‌کند."
                      : "لطفاً چند لحظه صبر کن؛ به‌محض انتخاب حرف، دور برای همه هم‌زمان شروع می‌شود."}
                  </p>
                </div>

                {isMyTurnToPick ? (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-xl mx-auto">
                    {room.letterChoices.map((letter) => (
                      <button
                        key={letter}
                        type="button"
                        onClick={() => pickLetter(letter)}
                        className="group rounded-2xl border-2 py-6 text-4xl font-extrabold transition-all hover:-translate-y-1 hover:scale-105 cursor-pointer shadow-md"
                        style={{
                          backgroundColor: "var(--gm-card)",
                          borderColor: "var(--gm-border-strong)",
                          color: "var(--gm-title)",
                        }}
                      >
                        {letter}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div
                    className="mx-auto max-w-sm rounded-2xl border p-5 flex items-center justify-center gap-3 text-sm font-bold"
                    style={{
                      backgroundColor: "var(--gm-card)",
                      borderColor: "var(--gm-border)",
                      color: "var(--gm-meta)",
                    }}
                  >
                    <Hand className="w-5 h-5 animate-pulse" />
                    <span>در انتظار انتخاب {room.letterPickerName}...</span>
                  </div>
                )}
              </div>
            )}

            {/* ================= ۳. حین بازی ================= */}
            {room.status === "PLAYING" && (
              <form
                onSubmit={stopRoundForAll}
                className="rounded-3xl border p-6 sm:p-7 space-y-6"
                style={{
                  backgroundColor: "var(--gm-surface)",
                  borderColor: "var(--gm-border-strong)",
                  boxShadow: "var(--gm-shadow)",
                }}
              >
                <div
                  className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b"
                  style={{ borderColor: "var(--gm-border)" }}
                >
                  <div className="flex items-center gap-4">
                    <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-[#8B2437] to-[#561622] text-[#F8DCA4] border border-[#D5AD68]/60 flex items-center justify-center text-3xl font-extrabold shadow-md">
                      {room.currentLetter}
                    </div>
                    <div>
                      <h2
                        className="text-lg sm:text-xl font-extrabold"
                        style={{ color: "var(--gm-title)" }}
                      >
                        حرف این دور: «{room.currentLetter}»
                      </h2>
                      <p
                        className="text-xs sm:text-sm mt-1"
                        style={{ color: "var(--gm-meta)" }}
                      >
                        هر کس زودتر تمام کند و «پایان دور» را بزند، بازی برای همه متوقف می‌شود!
                      </p>
                    </div>
                  </div>

                  <div
                    className="inline-flex items-center gap-2 rounded-2xl border px-4 py-2.5 text-base font-extrabold"
                    style={
                      secondsLeft <= 15
                        ? {
                            backgroundColor: "var(--gm-err-bg)",
                            borderColor: "var(--gm-err-text)",
                            color: "var(--gm-err-text)",
                          }
                        : {
                            backgroundColor: "var(--gm-card)",
                            borderColor: "var(--gm-border-strong)",
                            color: "var(--gm-title)",
                          }
                    }
                  >
                    <Clock className="h-5 w-5" />
                    <span>{toPersianDigits(secondsLeft)} ثانیه</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {room.categories.map((cat) => (
                    <div key={cat}>
                      <label
                        className="block text-xs font-bold mb-1.5"
                        style={{ color: "var(--gm-title)" }}
                      >
                        {cat}
                      </label>
                      <input
                        type="text"
                        value={answers[cat] || ""}
                        onChange={(e) =>
                          setAnswers((prev) => ({
                            ...prev,
                            [cat]: e.target.value,
                          }))
                        }
                        placeholder={`${cat} با «${room.currentLetter}»`}
                        className="gm-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                      />
                    </div>
                  ))}
                </div>

                <button
                  type="submit"
                  className="w-full py-3.5 rounded-xl bg-gradient-to-l from-[#7C2233] to-[#5E1624] hover:from-[#8D283B] hover:to-[#6E1A2A] text-[#FFF8EC] font-bold text-sm shadow-md inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Flag className="w-4 h-4" />
                  <span>تموم شد! پایان دور برای همه</span>
                </button>
              </form>
            )}

            {/* ================= ۴. امتیازدهی دستی (۰ / ۵ / ۱۰ / ۲۰) ================= */}
            {room.status === "SCORING" && room.lastRoundResult && (
              <div
                className="rounded-3xl border p-6 space-y-6"
                style={{
                  backgroundColor: "var(--gm-surface)",
                  borderColor: "var(--gm-border-strong)",
                  boxShadow: "var(--gm-shadow)",
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2
                      className="text-xl font-extrabold flex items-center gap-2"
                      style={{ color: "var(--gm-title)" }}
                    >
                      <Trophy className="h-5 w-5 text-[#D5AD68]" />
                      {`امتیازدهی دستی دور ${toPersianDigits(
                        room.lastRoundResult.roundNumber
                      )} (حرف «${room.lastRoundResult.letter}»)`}
                    </h2>
                    <p
                      className="text-xs mt-1"
                      style={{ color: "var(--gm-meta)" }}
                    >
                      {room.stoppedByName
                        ? `توقف دور توسط ${room.stoppedByName} • `
                        : ""}
                      برای هر خانه امتیاز مناسب (۰، ۵، ۱۰ یا ۲۰) را انتخاب کنید.
                    </p>
                  </div>

                  {isHost && (
                    <button
                      type="button"
                      onClick={nextRound}
                      className="px-5 py-2.5 rounded-xl bg-gradient-to-l from-[#7C2233] to-[#5E1624] text-[#FFF8EC] text-xs font-bold shadow cursor-pointer"
                    >
                      {room.currentRound >= room.totalRounds
                        ? "ثبت امتیازات و نمایش برنده نهایی"
                        : "ثبت امتیازات و نوبت نفر بعدی"}
                    </button>
                  )}
                </div>

                <div className="space-y-4">
                  {room.lastRoundResult.results.map((r) => (
                    <div
                      key={r.playerId}
                      className="rounded-2xl border p-4 sm:p-5 space-y-4"
                      style={{
                        backgroundColor: "var(--gm-card)",
                        borderColor: "var(--gm-border)",
                      }}
                    >
                      <div
                        className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b"
                        style={{ borderColor: "var(--gm-border)" }}
                      >
                        <span
                          className="text-base font-extrabold"
                          style={{ color: "var(--gm-title)" }}
                        >
                          {r.displayName}
                        </span>

                        <div className="flex items-center gap-3 text-xs">
                          <span style={{ color: "var(--gm-meta)" }}>
                            امتیاز این دور:{" "}
                            <strong style={{ color: "var(--gm-pomegranate)" }}>
                              +{toPersianDigits(r.roundScore)}
                            </strong>
                          </span>
                          <span
                            className="px-3 py-1 rounded-xl font-extrabold"
                            style={{
                              backgroundColor: "var(--gm-accent-soft)",
                              color: "var(--gm-title)",
                            }}
                          >
                            مجموع: {toPersianDigits(r.totalScore)}
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        {room.categories.map((cat) => {
                          const d = r.details[cat] || { text: "", score: 0 };
                          return (
                            <div
                              key={cat}
                              className="rounded-xl border p-3 space-y-2"
                              style={{
                                backgroundColor: "var(--gm-surface-alt)",
                                borderColor: "var(--gm-border)",
                              }}
                            >
                              <div className="flex items-center justify-between text-[11px]">
                                <span style={{ color: "var(--gm-meta)" }}>
                                  {cat}
                                </span>
                                <strong style={{ color: "var(--gm-title)" }}>
                                  {toPersianDigits(d.score)} امتیاز
                                </strong>
                              </div>

                              <p
                                className="text-sm font-bold truncate"
                                style={{ color: "var(--gm-ink)" }}
                              >
                                {d.text || "— (خالی)"}
                              </p>

                              <div className="grid grid-cols-4 gap-1 pt-1">
                                {SCORE_OPTIONS.map((opt) => {
                                  const selected = d.score === opt;
                                  return (
                                    <button
                                      key={opt}
                                      type="button"
                                      onClick={() =>
                                        setManualScore(r.playerId, cat, opt)
                                      }
                                      className="py-1 rounded-lg text-xs font-extrabold border transition-all cursor-pointer"
                                      style={
                                        selected
                                          ? {
                                              backgroundColor: "#641E2B",
                                              borderColor: "#D5AD68",
                                              color: "#FFF8EC",
                                            }
                                          : {
                                              backgroundColor: "var(--gm-card)",
                                              borderColor: "var(--gm-border)",
                                              color: "var(--gm-subtitle)",
                                            }
                                      }
                                    >
                                      {toPersianDigits(opt)}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ================= ۵. پایان بازی: جمع کل امتیاز تمام دورها و برنده نهایی ================= */}
            {room.status === "FINISHED" &&
              room.finalStandings &&
              room.finalStandings.length > 0 &&
              (() => {
                const topScore = room.finalStandings[0].totalScore;
                const winners = room.finalStandings.filter(
                  (s) => s.totalScore === topScore
                );
                const roundsHeader = room.finalStandings[0].roundScores;

                return (
                  <div
                    className="rounded-3xl border p-6 sm:p-7 space-y-6"
                    style={{
                      backgroundColor: "var(--gm-surface)",
                      borderColor: "#D5AD68",
                      boxShadow: "var(--gm-shadow)",
                    }}
                  >
                    <div
                      className="rounded-2xl border p-6 text-center space-y-3"
                      style={{
                        backgroundColor: "var(--gm-card)",
                        borderColor: "var(--gm-border-strong)",
                      }}
                    >
                      <div className="mx-auto w-14 h-14 rounded-2xl bg-gradient-to-br from-[#D5AD68] to-[#A87A35] text-white flex items-center justify-center shadow-md">
                        <Trophy className="w-8 h-8" />
                      </div>
                      <p
                        className="text-xs font-bold"
                        style={{ color: "var(--gm-pomegranate)" }}
                      >
                        پایان {toPersianDigits(room.totalRounds)} دور بازی • برنده نهایی
                      </p>
                      <h2
                        className="text-2xl sm:text-3xl font-extrabold"
                        style={{ color: "var(--gm-title)" }}
                      >
                        {winners.length > 1
                          ? `تساوی قهرمانان: ${winners
                              .map((w) => w.displayName)
                              .join(" و ")}`
                          : `قهرمان بازی: ${winners[0].displayName}`}
                      </h2>
                      <p
                        className="text-sm font-bold"
                        style={{ color: "var(--gm-meta)" }}
                      >
                        با مجموع کل{" "}
                        <strong style={{ color: "var(--gm-title)" }}>
                          {toPersianDigits(topScore)} امتیاز
                        </strong>{" "}
                        از جمع تمام {toPersianDigits(roundsHeader.length)} دور
                      </p>

                      {isHost && (
                        <div className="pt-2">
                          <button
                            type="button"
                            onClick={restartGame}
                            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-l from-[#315C48] to-[#234435] text-[#FFF8EC] text-xs font-bold shadow cursor-pointer"
                          >
                            <RotateCcw className="h-4 w-4" />
                            <span>شروع یک دست جدید در همین اتاق</span>
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-xs sm:text-sm">
                        <thead>
                          <tr
                            className="border-b"
                            style={{
                              borderColor: "var(--gm-border)",
                              color: "var(--gm-meta)",
                            }}
                          >
                            <th className="py-3 px-2 text-right">رتبه</th>
                            <th className="py-3 px-2 text-right">بازیکن</th>
                            {roundsHeader.map((rh) => (
                              <th
                                key={rh.roundNumber}
                                className="py-3 px-2 text-center whitespace-nowrap"
                              >
                                دور {toPersianDigits(rh.roundNumber)} ({rh.letter})
                              </th>
                            ))}
                            <th className="py-3 px-2 text-left whitespace-nowrap">
                              مجموع کل
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {room.finalStandings.map((st, idx) => (
                            <tr
                              key={st.playerId}
                              className="border-b last:border-b-0"
                              style={{
                                borderColor: "var(--gm-border)",
                                backgroundColor:
                                  st.totalScore === topScore
                                    ? "var(--gm-accent-soft)"
                                    : "transparent",
                              }}
                            >
                              <td
                                className="py-3.5 px-2 font-extrabold"
                                style={{ color: "var(--gm-pomegranate)" }}
                              >
                                {st.totalScore === topScore
                                  ? "🏆"
                                  : toPersianDigits(idx + 1)}
                              </td>
                              <td
                                className="py-3.5 px-2 font-extrabold whitespace-nowrap"
                                style={{ color: "var(--gm-title)" }}
                              >
                                {st.displayName}
                              </td>
                              {st.roundScores.map((rs) => (
                                <td
                                  key={rs.roundNumber}
                                  className="py-3.5 px-2 text-center font-semibold"
                                  style={{ color: "var(--gm-ink)" }}
                                >
                                  {toPersianDigits(rs.score)}
                                </td>
                              ))}
                              <td
                                className="py-3.5 px-2 text-left font-extrabold text-base"
                                style={{ color: "var(--gm-title)" }}
                              >
                                {toPersianDigits(st.totalScore)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })()}
          </div>
        )}
      </div>
    </main>
  );
}