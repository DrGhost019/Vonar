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
} from "lucide-react";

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
  details: Record<string, { text: string; isValid: boolean; isUnique: boolean; score: number }>;
}

interface RoomState {
  code: string;
  status: "WAITING" | "PLAYING" | "SCORING" | "FINISHED";
  hostPlayerId: string;
  maxPlayers: number;
  totalRounds: number;
  roundDurationSec: number;
  categories: string[];
  currentRound: number;
  currentLetter: string | null;
  roundEndsAt: number | null;
  players: Player[];
  lastRoundResult: {
    roundNumber: number;
    letter: string;
    results: RoundPlayerResult[];
  } | null;
}

export default function GamePage() {
  const socketRef = useRef<Socket | null>(null);
  const [connected, setConnected] = useState(false);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [room, setRoom] = useState<RoomState | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  // Lobby form state
  const [displayName, setDisplayName] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [totalRounds, setTotalRounds] = useState(5);
  const [roundDurationSec, setRoundDurationSec] = useState(90);

  // Playing state
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:3001";
    const s = io(socketUrl, { transports: ["websocket", "polling"] });
    socketRef.current = s;

    s.on("connect", () => setConnected(true));
    s.on("disconnect", () => setConnected(false));
    s.on("room:state", (state: RoomState) => {
      setRoom((prev) => {
        if (!prev || prev.currentRound !== state.currentRound) {
          setAnswers({});
          setSubmitted(false);
        }
        return state;
      });
    });
    s.on("room:notice", (data: { message: string }) => {
      setNotice(data.message);
      setTimeout(() => setNotice(null), 5000);
    });

    return () => {
      s.disconnect();
    };
  }, []);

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

  const isHost = Boolean(room && playerId && room.hostPlayerId === playerId);

  function createRoom(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    socketRef.current?.emit(
      "room:create",
      { displayName, totalRounds, roundDurationSec },
      (res: { ok?: boolean; error?: string; playerId?: string; room?: RoomState }) => {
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
    setError(null);
    socketRef.current?.emit(
      "room:join",
      { displayName, code: joinCode },
      (res: { ok?: boolean; error?: string; playerId?: string; room?: RoomState }) => {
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

  function submitRound(e: React.FormEvent) {
    e.preventDefault();
    setSubmitted(true);
    socketRef.current?.emit("game:submit", { answers }, () => {});
  }

  function nextRound() {
    socketRef.current?.emit("game:next-round", {}, () => {});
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
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div className="text-center max-w-2xl mx-auto">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-vonar-green/10 px-3.5 py-1 text-xs font-semibold text-vonar-green">
          <Users className="h-3.5 w-3.5" /> اتاق خصوصی • ۲ تا ۱۰ بازیکن • لحظه‌ای
        </span>
        <h1 className="mt-3 text-3xl font-extrabold text-vonar-crimson">بازی آنلاین اسم و فامیل</h1>
        <p className="mt-2 text-sm text-vonar-muted">
          رفیقات رو دعوت کن و یه دست اسم و فامیل بازی کن! پاسخ غیرتکراری ۱۰ امتیاز و پاسخ تکراری ۵ امتیاز داره.
        </p>
        <p className="mt-1 text-xs text-vonar-muted">
          وضعیت سرور بازی:{" "}
          <span className={connected ? "text-emerald-600 font-bold" : "text-red-600 font-bold"}>
            {connected ? "متصل" : "در حال اتصال به سرور Socket.IO..."}
          </span>
        </p>
      </div>

      {error && (
        <div className="rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700 max-w-2xl mx-auto">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-900 max-w-2xl mx-auto">
          {notice}
        </div>
      )}

      {!room ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
          <form onSubmit={createRoom} className="card-vonar p-6 space-y-4">
            <h2 className="text-lg font-bold text-vonar-crimson flex items-center gap-2">
              <PlusCircle className="h-5 w-5" /> ساخت اتاق خصوصی جدید
            </h2>
            <div>
              <label className="block text-xs font-semibold mb-1">نام نمایشی شما</label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={30}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="مثلاً: علی"
                className="input-vonar"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">تعداد دور بازی</label>
                <select
                  value={totalRounds}
                  onChange={(e) => setTotalRounds(Number(e.target.value))}
                  className="input-vonar"
                >
                  {[3, 5, 7, 10].map((n) => (
                    <option key={n} value={n}>{n} دور</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">زمان هر دور</label>
                <select
                  value={roundDurationSec}
                  onChange={(e) => setRoundDurationSec(Number(e.target.value))}
                  className="input-vonar"
                >
                  <option value={60}>۶۰ ثانیه</option>
                  <option value={90}>۹۰ ثانیه</option>
                  <option value={120}>۱۲۰ ثانیه</option>
                </select>
              </div>
            </div>
            <button type="submit" disabled={!connected} className="btn-primary w-full">
              ساخت اتاق و دریافت کد دعوت
            </button>
          </form>

          <form onSubmit={joinRoom} className="card-vonar p-6 space-y-4">
            <h2 className="text-lg font-bold text-vonar-green flex items-center gap-2">
              <LogIn className="h-5 w-5" /> ورود با کد اتاق
            </h2>
            <div>
              <label className="block text-xs font-semibold mb-1">نام نمایشی شما</label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={30}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="مثلاً: مریم"
                className="input-vonar"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">کد ۶ رقمی اتاق</label>
              <input
                type="text"
                dir="ltr"
                required
                maxLength={6}
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="AB12CD"
                className="input-vonar text-center uppercase tracking-[0.3em] font-bold"
              />
            </div>
            <button type="submit" disabled={!connected} className="btn-green w-full">
              ورود به اتاق دوستان
            </button>
          </form>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Room Header */}
          <div className="card-vonar p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="rounded-xl bg-vonar-crimson text-white px-4 py-2 text-center">
                <span className="block text-[10px] text-vonar-gold">کد اتاق</span>
                <span className="font-mono text-lg font-bold tracking-widest">{room.code}</span>
              </div>
              <button type="button" onClick={copyRoomCode} className="btn-secondary text-xs py-2">
                {copiedCode ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                {copiedCode ? "کپی شد" : "کپی کد دعوت"}
              </button>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs text-vonar-muted">
                دور {room.currentRound} از {room.totalRounds} • {room.players.length}/{room.maxPlayers} بازیکن
              </span>
              <button type="button" onClick={leaveRoom} className="btn-secondary text-xs py-2 text-red-600 border-red-200">
                <LogOut className="h-4 w-4" /> خروج
              </button>
            </div>
          </div>

          {/* Players Bar */}
          <div className="flex flex-wrap gap-2">
            {room.players.map((p) => (
              <div
                key={p.id}
                className={`rounded-xl border px-3.5 py-2 text-xs flex items-center gap-2 ${
                  p.isOnline ? "bg-white border-[#E9DCCB]" : "bg-gray-100 border-gray-200 opacity-60"
                }`}
              >
                <span className={`h-2 w-2 rounded-full ${p.isOnline ? "bg-emerald-500" : "bg-gray-400"}`} />
                <span className="font-bold">{p.displayName}</span>
                {p.isHost && <span className="text-[10px] text-vonar-pomegranate font-semibold">(میزبان)</span>}
                <span className="rounded-md bg-vonar-cream px-1.5 py-0.5 font-bold text-vonar-crimson">
                  {p.totalScore}
                </span>
                {room.status === "PLAYING" && p.submittedCurrentRound && (
                  <span className="text-emerald-600 font-bold">✓</span>
                )}
              </div>
            ))}
          </div>

          {/* WAITING */}
          {room.status === "WAITING" && (
            <div className="card-vonar p-8 text-center space-y-4">
              <h2 className="text-xl font-bold text-vonar-ink">منتظر پیوستن بازیکنان...</h2>
              <p className="text-sm text-vonar-muted">
                کد <strong className="font-mono text-vonar-crimson">{room.code}</strong> را برای دوستانت بفرست.
                پس از حضور حداقل ۲ بازیکن، میزبان می‌تواند بازی را آغاز کند.
              </p>
              {isHost ? (
                <button
                  type="button"
                  onClick={startGame}
                  disabled={room.players.filter((p) => p.isOnline).length < 2}
                  className="btn-primary px-8 py-3"
                >
                  <Play className="h-4 w-4" /> شروع بازی
                </button>
              ) : (
                <p className="text-xs text-vonar-pomegranate font-medium">
                  منتظر شروع بازی توسط میزبان هستیم...
                </p>
              )}
            </div>
          )}

          {/* PLAYING */}
          {room.status === "PLAYING" && (
            <form onSubmit={submitRound} className="card-vonar p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EFE3D3] pb-4">
                <div className="flex items-center gap-3">
                  <div className="h-14 w-14 rounded-2xl bg-vonar-crimson text-vonar-gold flex items-center justify-center text-3xl font-extrabold">
                    {room.currentLetter}
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-vonar-ink">
                      حرف این دور: «{room.currentLetter}»
                    </h2>
                    <p className="text-xs text-vonar-muted">
                      کلماتی بنویس که با حرف «{room.currentLetter}» شروع بشن.
                    </p>
                  </div>
                </div>
                <div className="inline-flex items-center gap-2 rounded-xl bg-vonar-cream px-4 py-2 text-base font-extrabold text-vonar-crimson">
                  <Clock className="h-5 w-5" /> {secondsLeft} ثانیه
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {room.categories.map((cat) => (
                  <div key={cat}>
                    <label className="block text-xs font-bold text-vonar-ink mb-1">{cat}</label>
                    <input
                      type="text"
                      disabled={submitted}
                      value={answers[cat] || ""}
                      onChange={(e) => setAnswers((prev) => ({ ...prev, [cat]: e.target.value }))}
                      placeholder={`${cat} با «${room.currentLetter}»`}
                      className="input-vonar"
                    />
                  </div>
                ))}
              </div>

              <button type="submit" disabled={submitted} className="btn-primary w-full py-3">
                {submitted ? "پاسخ‌های شما ثبت شد — منتظر سایر بازیکنان..." : "ثبت پاسخ‌های این دور"}
              </button>
            </form>
          )}

          {/* SCORING or FINISHED */}
          {(room.status === "SCORING" || room.status === "FINISHED") && room.lastRoundResult && (
            <div className="card-vonar p-6 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-extrabold text-vonar-crimson flex items-center gap-2">
                    <Trophy className="h-5 w-5 text-vonar-gold" />
                    {room.status === "FINISHED"
                      ? "پایان بازی و جدول نهایی!"
                      : `نتایج دور ${room.lastRoundResult.roundNumber} (حرف «${room.lastRoundResult.letter}»)`}
                  </h2>
                </div>
                {isHost && room.status === "SCORING" && (
                  <button type="button" onClick={nextRound} className="btn-primary">
                    شروع دور بعدی
                  </button>
                )}
                {isHost && room.status === "FINISHED" && (
                  <button type="button" onClick={restartGame} className="btn-green">
                    <RotateCcw className="h-4 w-4" /> بازی مجدد در همین اتاق
                  </button>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-[#EFE3D3] text-vonar-muted">
                      <th className="py-2 text-right">بازیکن</th>
                      {room.categories.map((cat) => (
                        <th key={cat} className="py-2 text-center">{cat}</th>
                      ))}
                      <th className="py-2 text-center">امتیاز دور</th>
                      <th className="py-2 text-left">مجموع</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F5EDE1]">
                    {room.lastRoundResult.results.map((r, idx) => (
                      <tr key={r.playerId} className={idx === 0 && room.status === "FINISHED" ? "bg-amber-50/70" : ""}>
                        <td className="py-3 font-bold">
                          {idx === 0 && room.status === "FINISHED" ? "🏆 " : ""}
                          {r.displayName}
                        </td>
                        {room.categories.map((cat) => {
                          const d = r.details[cat];
                          return (
                            <td key={cat} className="py-3 text-center">
                              <span className="block">{d?.text || "—"}</span>
                              <span
                                className={`text-[10px] font-bold ${
                                  d?.score === 10
                                    ? "text-emerald-600"
                                    : d?.score === 5
                                    ? "text-amber-600"
                                    : "text-gray-400"
                                }`}
                              >
                                ({d?.score ?? 0})
                              </span>
                            </td>
                          );
                        })}
                        <td className="py-3 text-center font-bold text-vonar-pomegranate">
                          +{r.roundScore}
                        </td>
                        <td className="py-3 text-left font-extrabold text-vonar-crimson">
                          {r.totalScore}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
