import http from "http";
import { Server } from "socket.io";
import { jwtVerify } from "jose";
import { PrismaClient } from "@prisma/client";
import "dotenv/config";

const prisma = new PrismaClient();
const PORT = Number(process.env.SOCKET_PORT || 3001);
const ALLOWED_ORIGIN = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

const PERSIAN_LETTERS = [
  "ا", "ب", "پ", "ت", "ج", "چ", "ح", "خ", "د", "ر",
  "ز", "س", "ش", "ص", "ط", "ع", "ف", "ق", "ک", "گ",
  "ل", "م", "ن", "و", "ه", "ی",
];

const DEFAULT_CATEGORIES = [
  "اسم", "فامیل", "شهر", "کشور", "غذا", "میوه", "حیوان", "اشیا",
];

const ALLOWED_MANUAL_SCORES = new Set([0, 5, 10, 20]);
const ALLOWED_CATEGORIES = new Set([
  "اسم", "فامیل", "شهر", "کشور", "غذا", "میوه", "حیوان", "اشیا",
  "گل", "رنگ", "شغل", "ورزش", "فیلم", "کتاب",
]);

const eventRateMap = new Map();
function checkSocketEventRate(socket, eventName, maxPer10Sec) {
  const key = `${socket.data.userId || socket.id}:${eventName}`;
  const now = Date.now();
  const rec = eventRateMap.get(key);
  if (!rec || now > rec.resetAt) {
    eventRateMap.set(key, { count: 1, resetAt: now + 10_000 });
    return true;
  }
  if (rec.count >= maxPer10Sec) return false;
  rec.count += 1;
  return true;
}

const joiningLocks = new Set();

setInterval(() => {
  const now = Date.now();
  for (const [k, v] of eventRateMap.entries()) {
    if (now > v.resetAt) eventRateMap.delete(k);
  }
  for (const [k, v] of createRoomRateMap.entries()) {
    if (now > v.resetAt) createRoomRateMap.delete(k);
  }
}, 5 * 60 * 1000).unref();

function generateRoomCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

function pickRandomFourLetters(usedLetters) {
  let pool = PERSIAN_LETTERS.filter((l) => !usedLetters.has(l));
  if (pool.length < 4) {
    pool = [...PERSIAN_LETTERS];
  }
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, 4);
}

const rooms = new Map();

const server = http.createServer((req, res) => {
  if (req.url === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: true, activeRooms: rooms.size }));
    return;
  }
  res.writeHead(404);
  res.end();
});

const io = new Server(server, {
  cors: {
    origin: [ALLOWED_ORIGIN, "http://localhost:3000", "http://127.0.0.1:3000"],
    methods: ["GET", "POST"],
    credentials: true,
  },
});

const rawJwtSecret = process.env.JWT_SECRET?.trim();
if (process.env.NODE_ENV === "production" && (!rawJwtSecret || rawJwtSecret.length < 32)) {
  throw new Error("JWT_SECRET must be set (>= 32 chars) for Socket.IO in production.");
}
const SOCKET_SECRET = rawJwtSecret && rawJwtSecret.length >= 32
  ? new TextEncoder().encode(rawJwtSecret)
  : null;

const createRoomRateMap = new Map();
function canCreateRoom(userId) {
  const now = Date.now();
  const rec = createRoomRateMap.get(userId);
  if (!rec || now > rec.resetAt) {
    createRoomRateMap.set(userId, { count: 1, resetAt: now + 10 * 60 * 1000 });
    return true;
  }
  if (rec.count >= 6) return false;
  rec.count += 1;
  return true;
}

io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token;
    if (!token || typeof token !== "string") {
      return next(new Error("لطفاً ابتدا وارد حساب کاربری خود شوید."));
    }
    if (!SOCKET_SECRET) {
      return next(new Error("خطای پیکربندی سرور بازی؛ کلید امنیتی تنظیم نشده است."));
    }
    const { payload } = await jwtVerify(token, SOCKET_SECRET);
    if (payload.type !== "socket" || typeof payload.userId !== "string") {
      return next(new Error("لطفاً ابتدا وارد حساب کاربری خود شوید."));
    }
    socket.data.userId = payload.userId;
    socket.data.authDisplayName = String(payload.displayName || "بازیکن وُنار").slice(0, 30);
    return next();
  } catch {
    return next(new Error("لطفاً ابتدا وارد حساب کاربری خود شوید."));
  }
});


function serializeRoom(room) {
  return {
    code: room.code,
    status: room.status,
    hostPlayerId: room.hostPlayerId,
    maxPlayers: room.maxPlayers,
    totalRounds: room.totalRounds,
    roundDurationSec: room.roundDurationSec,
    categories: room.categories,
    currentRound: room.currentRound,
    currentLetter: room.currentLetter,
    letterPickerId: room.letterPickerId,
    letterPickerName: room.letterPickerName,
    letterChoices: room.letterChoices,
    letterPickEndsAt: room.letterPickEndsAt,
    roundEndsAt: room.roundEndsAt,
    stoppedByName: room.stoppedByName,
    players: room.players.map((p) => ({
      id: p.id,
      displayName: p.displayName,
      isHost: p.id === room.hostPlayerId,
      isOnline: p.isOnline,
      totalScore: p.totalScore,
      submittedCurrentRound: room.submittedPlayerIds.has(p.id),
    })),
    lastRoundResult: room.lastRoundResult,
    roundHistory: room.roundHistory || [],
    finalStandings: room.finalStandings || null,
  };
}

function broadcastRoom(room) {
  io.to(room.code).emit("room:state", serializeRoom(room));
}

function getActivePlayerRoom(socket) {
  const code = socket.data.roomCode;
  const playerId = socket.data.playerId;
  if (!code || !playerId) return null;
  const room = rooms.get(code);
  if (!room) return null;
  const player = room.players.find((p) => p.id === playerId && p.isOnline);
  if (!player) return null;
  return { room, player };
}

function clearRoomTimers(room) {
  if (room.timer) {
    clearTimeout(room.timer);
    room.timer = null;
  }
  if (room.pickTimer) {
    clearTimeout(room.pickTimer);
    room.pickTimer = null;
  }
}

/**
 * مرحله ۱ هر دور: انتخاب نوبتی حرف از میان ۴ حرف تصادفی با مهلت ۱۰ ثانیه
 */
function startLetterPickPhase(room) {
  clearRoomTimers(room);
  room.currentRound += 1;

  const onlinePlayers = room.players.filter((p) => p.isOnline);
  const pickerPool = onlinePlayers.length > 0 ? onlinePlayers : room.players;
  const pickerIndex = (room.currentRound - 1) % pickerPool.length;
  const picker = pickerPool[pickerIndex];

  const choices = pickRandomFourLetters(room.usedLetters);

  room.status = "PICKING_LETTER";
  room.letterPickerId = picker.id;
  room.letterPickerName = picker.displayName;
  room.letterChoices = choices;
  room.letterPickEndsAt = Date.now() + 10 * 1000;
  room.currentLetter = null;
  room.stoppedByName = null;
  room.roundEndsAt = null;
  room.currentAnswers = new Map();
  room.submittedPlayerIds = new Set();

  broadcastRoom(room);

  // اگر ظرف ۱۰ ثانیه انتخاب نکند، سرور خودکار از بین همین ۴ حرف انتخاب می‌کند
  room.pickTimer = setTimeout(() => {
    if (room.status === "PICKING_LETTER") {
      const autoLetter =
        room.letterChoices[Math.floor(Math.random() * room.letterChoices.length)];
      io.to(room.code).emit("room:notice", {
        message: `زمان انتخاب تمام شد! حرف «${autoLetter}» به‌صورت خودکار انتخاب گردید.`,
      });
      beginPlayingWithLetter(room, autoLetter);
    }
  }, 10 * 1000);
}

/**
 * مرحله ۲: شروع رسمی بازی برای همه با حرف انتخاب‌شده
 */
async function beginPlayingWithLetter(room, letter) {
  if (room.startingRound) return;
  room.startingRound = true;
  try {
    if (room.dbId) {
      const dbRound = await prisma.$transaction(async (tx) => {
        await tx.gameRoom.update({
          where: { id: room.dbId },
          data: { status: "PLAYING", currentRound: room.currentRound },
        });
        return tx.gameRound.upsert({
          where: {
            roomId_roundNumber: {
              roomId: room.dbId,
              roundNumber: room.currentRound,
            },
          },
          update: { letter },
          create: {
            roomId: room.dbId,
            roundNumber: room.currentRound,
            letter,
          },
        });
      });
      room.currentRoundDbId = dbRound.id;
    }

    clearRoomTimers(room);
    room.usedLetters.add(letter);
    room.currentLetter = letter;
    room.letterChoices = [];
    room.letterPickEndsAt = null;
    room.status = "PLAYING";
    room.currentAnswers = new Map();
    room.submittedPlayerIds = new Set();
    room.stoppedByName = null;
    room.roundEndsAt = Date.now() + room.roundDurationSec * 1000;

    room.timer = setTimeout(() => {
      enterManualScoring(room, null);
    }, room.roundDurationSec * 1000);

    broadcastRoom(room);
  } catch (err) {
    console.error("Error creating round in DB:", err);
    io.to(room.code).emit("room:notice", {
      message: "خطا در ثبت شروع دور در دیتابیس؛ لطفاً دوباره تلاش کنید.",
    });
  } finally {
    room.startingRound = false;
  }
}

/**
 * مرحله ۳: پایان فوری دور (به محض زدن دکمه پایان توسط اولین نفر یا اتمام زمان) و ورود به امتیازدهی دستی
 */
function enterManualScoring(room, stopperName) {
  if (room.status !== "PLAYING") return;
  clearRoomTimers(room);

  room.status = "SCORING";
  room.roundEndsAt = null;
  room.stoppedByName = stopperName;

  const playerResults = room.players.map((player) => {
    const answers = room.currentAnswers.get(player.id) || {};
    const details = {};
    for (const cat of room.categories) {
      const raw = String(answers[cat] || "").trim();
      details[cat] = { text: raw, score: 0 };
    }
    return {
      playerId: player.id,
      displayName: player.displayName,
      roundScore: 0,
      totalScore: player.totalScore,
      details,
    };
  });

  room.lastRoundResult = {
    roundNumber: room.currentRound,
    letter: room.currentLetter,
    results: playerResults,
  };

  if (stopperName) {
    io.to(room.code).emit("room:notice", {
      message: `${stopperName} زودتر از همه تمام کرد و دور برای همه به پایان رسید!`,
    });
  }

  broadcastRoom(room);
}

/**
 * ثبت نهایی امتیازهای دستی این دور در مجموع بازیکنان و دیتابیس
 */
async function commitRoundScores(room) {
  if (!room.lastRoundResult) return;
  if (!room.committedRounds) room.committedRounds = new Set();
  const roundNum = room.lastRoundResult.roundNumber;
  if (room.committedRounds.has(roundNum)) return;

  const dbAnswerRows = [];
  const roundScoresMap = {};
  const projectedTotals = new Map();

  for (const res of room.lastRoundResult.results) {
    const player = room.players.find((p) => p.id === res.playerId);
    if (!player) continue;

    let roundSum = 0;
    for (const cat of room.categories) {
      const d = res.details[cat] || { text: "", score: 0 };
      roundSum += d.score;
      if (room.currentRoundDbId && player.dbId) {
        dbAnswerRows.push({
          roundId: room.currentRoundDbId,
          playerId: player.dbId,
          category: cat,
          answerText: d.text,
          isValid: d.score > 0,
          isUnique: d.score >= 10,
          score: d.score,
        });
      }
    }

    roundScoresMap[res.playerId] = roundSum;
    const prevSum = room.roundHistory.reduce((s, rh) => s + (rh.scores[player.id] || 0), 0);
    projectedTotals.set(player.id, prevSum + roundSum);
  }

  // ثبت اتمیک امتیازات در دیتابیس پیش از تغییر وضعیت حافظه
  if (room.dbId) {
    await prisma.$transaction(async (tx) => {
      if (room.currentRoundDbId) {
        await tx.gameRound.update({
          where: { id: room.currentRoundDbId },
          data: { endedAt: new Date() },
        });
      }
      if (dbAnswerRows.length > 0) {
        await tx.gameAnswer.createMany({ data: dbAnswerRows, skipDuplicates: true });
      }
      for (const p of room.players) {
        if (p.dbId) {
          await tx.gamePlayer.update({
            where: { id: p.dbId },
            data: { totalScore: projectedTotals.get(p.id) ?? p.totalScore },
          });
        }
      }
    });
  }

  room.committedRounds.add(roundNum);
  room.roundHistory.push({
    roundNumber: roundNum,
    letter: room.lastRoundResult.letter,
    scores: roundScoresMap,
  });

  for (const player of room.players) {
    player.totalScore = room.roundHistory.reduce(
      (sum, rh) => sum + (rh.scores[player.id] || 0),
      0
    );
  }
  for (const r of room.lastRoundResult.results) {
    r.roundScore = roundScoresMap[r.playerId] || 0;
    const pl = room.players.find((p) => p.id === r.playerId);
    if (pl) r.totalScore = pl.totalScore;
  }
  room.lastRoundResult.results.sort((a, b) => b.totalScore - a.totalScore);
  room.finalStandings = [...room.players]
    .map((p) => ({
      playerId: p.id,
      displayName: p.displayName,
      totalScore: p.totalScore,
      roundScores: room.roundHistory.map((rh) => ({
        roundNumber: rh.roundNumber,
        letter: rh.letter,
        score: rh.scores[p.id] || 0,
      })),
    }))
    .sort((a, b) => b.totalScore - a.totalScore);
}

io.on("connection", (socket) => {
  socket.on("room:create", async (payload, cb) => {
    if (socket.data.roomTransition) {
      return cb?.({ error: "درخواست قبلی اتاق در حال پردازش است؛ لطفاً لحظه‌ای صبر کنید." });
    }
    socket.data.roomTransition = true;
    try {
      if (socket.data.roomCode && rooms.has(socket.data.roomCode)) {
        return cb?.({ error: "شما هم‌اکنون در اتاق دیگری حضور دارید؛ ابتدا از اتاق فعلی خارج شوید." });
      }
      if (rooms.size >= 200) {
        return cb?.({ error: "ظرفیت اتاق‌های فعال سرور در حال حاضر پر است." });
      }
      if (!canCreateRoom(socket.data.userId)) {
        return cb?.({ error: "تعداد اتاق‌های ساخته‌شده شما در ۱۰ دقیقه اخیر بیش از حد مجاز است." });
      }
      const displayName = String(socket.data.authDisplayName || payload?.displayName || "").trim().slice(0, 30);
      if (displayName.length < 2) {
        return cb?.({ error: "لطفاً نام نمایشی معتبر (حداقل ۲ حرف) وارد کنید." });
      }

      const totalRounds = Math.min(12, Math.max(1, Number(payload?.totalRounds) || 9));
      const roundDurationSec = Math.min(120, Math.max(60, Number(payload?.roundDurationSec) || 90));
      let categories = DEFAULT_CATEGORIES;
      if (Array.isArray(payload?.categories) && payload.categories.length >= 3) {
        const cleaned = Array.from(
          new Set(
            payload.categories
              .map((c) => String(c || "").trim().slice(0, 24))
              .filter((c) => c.length > 0 && ALLOWED_CATEGORIES.has(c))
          )
        ).slice(0, 10);
        if (cleaned.length < 3) {
          return cb?.({ error: "حداقل ۳ دسته‌بندی معتبر و غیرتکراری لازم است." });
        }
        categories = cleaned;
      }

      let code = generateRoomCode();
      while (rooms.has(code)) code = generateRoomCode();

      const playerId = socket.id;
      let dbRoom = null;
      let dbPlayer = null;
      try {
        dbRoom = await prisma.gameRoom.create({
          data: {
            code,
            hostSocketId: socket.id,
            hostName: displayName,
            status: "WAITING",
            maxPlayers: 10,
            totalRounds,
            roundDurationSec,
            categories,
          },
        });
        dbPlayer = await prisma.gamePlayer.create({
          data: {
            roomId: dbRoom.id,
            socketId: socket.id,
            displayName,
            isHost: true,
            isOnline: true,
          },
        });
      } catch (err) {
        console.error("DB room create warning:", err.message);
      }

      if (!socket.connected) {
        try {
          if (dbPlayer?.id) {
            await prisma.gamePlayer.update({ where: { id: dbPlayer.id }, data: { isOnline: false } });
          }
          if (dbRoom?.id) {
            await prisma.gameRoom.update({ where: { id: dbRoom.id }, data: { status: "CLOSED" } });
          }
        } catch (cleanupErr) {
          console.error("room:create disconnect cleanup error:", cleanupErr);
        }
        return cb?.({ error: "اتصال شما پیش از ساخت اتاق قطع شد." });
      }

      const room = {
        code,
        dbId: dbRoom?.id || null,
        hostPlayerId: playerId,
        status: "WAITING",
        maxPlayers: 10,
        totalRounds,
        roundDurationSec,
        categories,
        currentRound: 0,
        currentLetter: null,
        letterPickerId: null,
        letterPickerName: null,
        letterChoices: [],
        letterPickEndsAt: null,
        currentRoundDbId: null,
        roundEndsAt: null,
        stoppedByName: null,
        usedLetters: new Set(),
        currentAnswers: new Map(),
        submittedPlayerIds: new Set(),
        lastRoundResult: null,
        roundHistory: [],
        finalStandings: null,
        timer: null,
        pickTimer: null,
        lastActivityAt: Date.now(),
        players: [
          {
            id: playerId,
            userId: socket.data.userId,
            dbId: dbPlayer?.id || null,
            displayName,
            isOnline: true,
            totalScore: 0,
          },
        ],
      };

      rooms.set(code, room);
      socket.join(code);
      socket.data.roomCode = code;
      socket.data.playerId = playerId;

      cb?.({ ok: true, playerId, room: serializeRoom(room) });
      broadcastRoom(room);
    } catch (err) {
      console.error("room:create error:", err);
      cb?.({ error: "خطا در ایجاد اتاق بازی" });
    } finally {
      socket.data.roomTransition = false;
    }
  });

  socket.on("room:join", async (payload, cb) => {
    if (socket.data.roomTransition) {
      return cb?.({ error: "درخواست قبلی اتاق در حال پردازش است؛ لطفاً لحظه‌ای صبر کنید." });
    }
    socket.data.roomTransition = true;
    const rawJoinCode = String(payload?.code || "").trim().toUpperCase();
    const joinLockKey = `${rawJoinCode}:${socket.data.userId}`;
    if (joiningLocks.has(joinLockKey)) {
      socket.data.roomTransition = false;
      return cb?.({ error: "درخواست ورود شما در حال پردازش است؛ لطفاً لحظه‌ای صبر کنید." });
    }
    joiningLocks.add(joinLockKey);
    try {
      if (socket.data.roomCode && socket.data.roomCode !== rawJoinCode && rooms.has(socket.data.roomCode)) {
        return cb?.({ error: "شما هم‌اکنون در اتاق دیگری حضور دارید؛ ابتدا از اتاق فعلی خارج شوید." });
      }
      if (!checkSocketEventRate(socket, "room:join", 10)) {
        return cb?.({ error: "تعداد تلاش‌های ورود بیش از حد مجاز است." });
      }
      const displayName = String(socket.data.authDisplayName || "").trim().slice(0, 30);
      const code = String(payload?.code || "").trim().toUpperCase();
      if (displayName.length < 2) {
        return cb?.({ error: "لطفاً نام نمایشی خود را وارد کنید." });
      }

      const room = rooms.get(code);
      if (!room) {
        return cb?.({ error: "اتاقی با این کد پیدا نشد. کد اتاق را دوباره بررسی کنید." });
      }
      const existingOnline = room.players.find((p) => p.userId === socket.data.userId && p.isOnline);
      if (existingOnline) {
        return cb?.({ error: "شما هم‌اکنون در این اتاق حضور دارید." });
      }

      const offlinePlayer = room.players.find((p) => p.userId === socket.data.userId && !p.isOnline);
      if (offlinePlayer) {
        if (offlinePlayer.dbId) {
          await prisma.gamePlayer.update({
            where: { id: offlinePlayer.dbId },
            data: { socketId: socket.id, isOnline: true, displayName },
          });
        }
        if (!socket.connected || !rooms.has(code)) {
          if (offlinePlayer.dbId) {
            await prisma.gamePlayer.update({
              where: { id: offlinePlayer.dbId },
              data: { isOnline: false },
            }).catch((e) => console.error("reconnect revert error:", e));
          }
          return cb?.({ error: "اتصال قطع شد." });
        }
        const oldId = offlinePlayer.id;
        offlinePlayer.id = socket.id;
        offlinePlayer.isOnline = true;
        offlinePlayer.displayName = displayName;
        if (room.hostPlayerId === oldId) room.hostPlayerId = socket.id;
        if (room.letterPickerId === oldId) room.letterPickerId = socket.id;
        if (room.currentAnswers.has(oldId)) {
          room.currentAnswers.set(socket.id, room.currentAnswers.get(oldId));
          room.currentAnswers.delete(oldId);
        }
        if (room.submittedPlayerIds.has(oldId)) {
          room.submittedPlayerIds.delete(oldId);
          room.submittedPlayerIds.add(socket.id);
        }
        if (room.lastRoundResult?.results) {
          for (const r of room.lastRoundResult.results) {
            if (r.playerId === oldId) r.playerId = socket.id;
          }
        }
        for (const rh of room.roundHistory || []) {
          if (rh.scores && Object.prototype.hasOwnProperty.call(rh.scores, oldId)) {
            rh.scores[socket.id] = rh.scores[oldId];
            delete rh.scores[oldId];
          }
        }

        room.lastActivityAt = Date.now();
        socket.join(code);
        socket.data.roomCode = code;
        socket.data.playerId = socket.id;
        cb?.({ ok: true, playerId: socket.id, room: serializeRoom(room) });
        broadcastRoom(room);
        return;
      }

      if (room.status !== "WAITING") {
        return cb?.({ error: "بازی در این اتاق شروع شده است و امکان ورود جدید وجود ندارد." });
      }
      if (room.players.length >= room.maxPlayers) {
        return cb?.({ error: "ظرفیت این اتاق (۱۰ نفر) تکمیل شده است." });
      }

      const playerId = socket.id;
      let dbPlayer = null;
      try {
        if (room.dbId) {
          dbPlayer = await prisma.gamePlayer.create({
            data: {
              roomId: room.dbId,
              socketId: socket.id,
              displayName,
              isHost: false,
              isOnline: true,
            },
          });
        }
      } catch (err) {
        console.error("DB player join warning:", err.message);
      }

      if (
        !socket.connected ||
        !rooms.has(code) ||
        room.status !== "WAITING" ||
        room.players.some((p) => p.userId === socket.data.userId && p.isOnline) ||
        room.players.length >= room.maxPlayers
      ) {
        if (dbPlayer?.id) {
          try {
            await prisma.gamePlayer.update({ where: { id: dbPlayer.id }, data: { isOnline: false } });
          } catch (cleanupErr) {
            console.error("room:join disconnect cleanup error:", cleanupErr);
          }
        }
        return cb?.({ error: "اتصال قطع شد یا وضعیت اتاق تغییر کرده است." });
      }

      room.players.push({
        id: playerId,
        userId: socket.data.userId,
        dbId: dbPlayer?.id || null,
        displayName,
        isOnline: true,
        totalScore: 0,
      });
      room.lastActivityAt = Date.now();

      socket.join(code);
      socket.data.roomCode = code;
      socket.data.playerId = playerId;

      cb?.({ ok: true, playerId, room: serializeRoom(room) });
      broadcastRoom(room);
    } catch (err) {
      console.error("room:join error:", err);
      cb?.({ error: "خطا در ورود به اتاق" });
    } finally {
      joiningLocks.delete(joinLockKey);
      socket.data.roomTransition = false;
    }
  });

  socket.on("game:start", async (_, cb) => {
    if (!checkSocketEventRate(socket, "game:start", 5)) return cb?.({ error: "تعداد درخواست‌ها بیش از حد مجاز است؛ لطفاً کمی صبر کنید." });
    const active = getActivePlayerRoom(socket);
    if (!active) return cb?.({ error: "اتاق یافت نشد یا شما از اتاق خارج شده‌اید." });
    const { room } = active;
    if (room.hostPlayerId !== socket.data.playerId) {
      return cb?.({ error: "فقط میزبان می‌تواند بازی را شروع کند." });
    }
    const onlinePlayers = room.players.filter((p) => p.isOnline);
    if (onlinePlayers.length < 2) {
      return cb?.({ error: "برای شروع بازی حداقل ۲ بازیکن آنلاین لازم است." });
    }
    room.lastActivityAt = Date.now();
    startLetterPickPhase(room);
    cb?.({ ok: true });
  });

  // انتخاب حرف توسط بازیکنی که نوبتش است
  socket.on("game:pick-letter", async (payload, cb) => {
    if (!checkSocketEventRate(socket, "game:pick-letter", 10)) return cb?.({ error: "تعداد درخواست‌ها بیش از حد مجاز است؛ لطفاً کمی صبر کنید." });
    const active = getActivePlayerRoom(socket);
    const room = active?.room;
    if (!room || room.status !== "PICKING_LETTER") {
      return cb?.({ error: "در حال حاضر زمان انتخاب حرف نیست." });
    }
    if (room.letterPickerId !== socket.data.playerId) {
      return cb?.({ error: "الان نوبت شما برای انتخاب حرف نیست." });
    }
    const letter = String(payload?.letter || "");
    if (!room.letterChoices.includes(letter)) {
      return cb?.({ error: "حرف انتخاب‌شده معتبر نیست." });
    }
    room.lastActivityAt = Date.now();
    await beginPlayingWithLetter(room, letter);
    cb?.({ ok: true });
  });

  // همگام‌سازی زنده پاسخ‌های در حال تایپ (تا وقتی نفر اول پایان را زد، پاسخ‌های بقیه هم حفظ شود)
  socket.on("game:draft-answers", (payload) => {
    if (!checkSocketEventRate(socket, "draft", 40)) return;
    const active = getActivePlayerRoom(socket);
    const room = active?.room;
    if (!room || room.status !== "PLAYING") return;
    room.currentAnswers.set(socket.data.playerId, payload?.answers || {});
  });

  // اولین نفری که دکمه پایان را می‌زند، دور برای همه بلافاصله تمام می‌شود
  socket.on("game:submit", async (payload, cb) => {
    if (!checkSocketEventRate(socket, "submit", 5)) return cb?.({ error: "درخواست تکراری است." });
    const active = getActivePlayerRoom(socket);
    const room = active?.room;
    if (!room || room.status !== "PLAYING") {
      return cb?.({ error: "دور فعالی برای پایان دادن وجود ندارد." });
    }
    const playerId = active.player.id;
    const player = active.player;
    room.currentAnswers.set(playerId, payload?.answers || {});
    room.submittedPlayerIds.add(playerId);
    room.lastActivityAt = Date.now();

    enterManualScoring(room, player?.displayName || "یک بازیکن");
    cb?.({ ok: true });
  });

  // امتیازدهی دستی هر خانه (۰، ۵، ۱۰، ۲۰)
  socket.on("game:set-score", (payload, cb) => {
    if (!checkSocketEventRate(socket, "game:set-score", 60)) return cb?.({ error: "تعداد درخواست‌ها بیش از حد مجاز است؛ لطفاً کمی صبر کنید." });
    const active = getActivePlayerRoom(socket);
    const room = active?.room;
    if (!room || room.status !== "SCORING" || !room.lastRoundResult) {
      return cb?.({ error: "در حال حاضر در مرحله امتیازدهی نیستیم." });
    }
    if (room.hostPlayerId !== socket.data.playerId) {
      return cb?.({ error: "فقط میزبان اتاق مجاز به ثبت یا تغییر امتیازهاست." });
    }
    const { targetPlayerId, category, score } = payload || {};
    if (!room.categories.includes(category)) {
      return cb?.({ error: "دسته‌بندی نامعتبر است." });
    }
    const numScore = Number(score);
    if (!ALLOWED_MANUAL_SCORES.has(numScore)) {
      return cb?.({ error: "امتیاز مجاز فقط ۰، ۵، ۱۰ یا ۲۰ است." });
    }

    const row = room.lastRoundResult.results.find((r) => r.playerId === targetPlayerId);
    if (!row || !row.details[category]) {
      return cb?.({ error: "خانه مورد نظر یافت نشد." });
    }

    row.details[category].score = numScore;
    row.roundScore = Object.values(row.details).reduce((sum, d) => sum + d.score, 0);
    const player = room.players.find((p) => p.id === targetPlayerId);
    row.totalScore = (player?.totalScore || 0) + row.roundScore;

    room.lastActivityAt = Date.now();
    broadcastRoom(room);
    cb?.({ ok: true });
  });

  // تأیید امتیازات دستی و رفتن به انتخاب حرف نفر بعدی (یا پایان بازی)
  socket.on("game:next-round", async (_, cb) => {
    if (!checkSocketEventRate(socket, "game:next-round", 5)) return cb?.({ error: "تعداد درخواست‌ها بیش از حد مجاز است؛ لطفاً کمی صبر کنید." });
    const active = getActivePlayerRoom(socket);
    if (!active) return cb?.({ error: "اتاق یافت نشد یا شما از اتاق خارج شده‌اید." });
    const { room } = active;
    if (room.hostPlayerId !== socket.data.playerId) {
      return cb?.({ error: "فقط میزبان می‌تواند امتیازها را نهایی کرده و به دور بعدی برود." });
    }
    if (room.status !== "SCORING" || !room.lastRoundResult) {
      return cb?.({ error: "در حال حاضر در مرحله امتیازدهی نیستیم." });
    }
    if (room.committingScores) {
      return cb?.({ error: "در حال ثبت امتیازهای این دور هستیم؛ لطفاً کمی صبر کنید." });
    }

    room.committingScores = true;
    try {
      await commitRoundScores(room);

      if (room.currentRound >= room.totalRounds) {
        if (room.dbId) {
          await prisma.gameRoom.update({ where: { id: room.dbId }, data: { status: "FINISHED" } });
        }
        room.status = "FINISHED";
        broadcastRoom(room);
        return cb?.({ ok: true });
      }

      room.lastActivityAt = Date.now();
      startLetterPickPhase(room);
      return cb?.({ ok: true });
    } catch (err) {
      console.error("game:next-round error:", err);
      return cb?.({ error: "خطا در ثبت امتیازهای دور در دیتابیس؛ لطفاً دوباره تلاش کنید." });
    } finally {
      room.committingScores = false;
    }
  });

  socket.on("game:restart", async (_, cb) => {
    if (!checkSocketEventRate(socket, "game:restart", 5)) return cb?.({ error: "تعداد درخواست‌ها بیش از حد مجاز است؛ لطفاً کمی صبر کنید." });
    const active = getActivePlayerRoom(socket);
    if (!active) return cb?.({ error: "اتاق یافت نشد یا شما از اتاق خارج شده‌اید." });
    const { room } = active;
    if (room.hostPlayerId !== socket.data.playerId) {
      return cb?.({ error: "فقط میزبان می‌تواند بازی را مجدد شروع کند." });
    }
    clearRoomTimers(room);
    room.status = "WAITING";
    room.currentRound = 0;
    room.currentLetter = null;
    room.letterPickerId = null;
    room.letterPickerName = null;
    room.letterChoices = [];
    room.letterPickEndsAt = null;
    room.stoppedByName = null;
    room.lastRoundResult = null;
    room.roundHistory = [];
    room.finalStandings = null;
    room.usedLetters.clear();
    if (room.committedRounds) room.committedRounds.clear();
    room.committingScores = false;
    room.players.forEach((p) => {
      p.totalScore = 0;
    });
        if (room.dbId) {
      try {
        const result = await prisma.$transaction(async (tx) => {
          await tx.gameRoom.update({
            where: { id: room.dbId },
            data: {
              status: "FINISHED",
              code: `${room.code}_ARC_${Date.now().toString(36)}`,
            },
          });
          const freshRoom = await tx.gameRoom.create({
            data: {
              code: room.code,
              hostSocketId: socket.id,
              hostName: room.players.find((p) => p.id === room.hostPlayerId)?.displayName || "میزبان",
              status: "WAITING",
              maxPlayers: room.maxPlayers,
              totalRounds: room.totalRounds,
              roundDurationSec: room.roundDurationSec,
              categories: room.categories,
            },
          });
          const playerMap = new Map();
          for (const p of room.players) {
            const createdPlayer = await tx.gamePlayer.create({
              data: {
                roomId: freshRoom.id,
                socketId: p.id,
                displayName: p.displayName,
                isHost: p.id === room.hostPlayerId,
                isOnline: p.isOnline,
                totalScore: 0,
              },
            });
            playerMap.set(p.id, createdPlayer.id);
          }
          return { freshRoomId: freshRoom.id, playerMap };
        });
        room.dbId = result.freshRoomId;
        room.players.forEach((p) => {
          p.dbId = result.playerMap.get(p.id) || null;
        });
      } catch (err) {
        console.error("DB restart archive warning:", err.message);
      }
    }
    room.lastActivityAt = Date.now();
    broadcastRoom(room);
    cb?.({ ok: true });
  });

  socket.on("room:leave", () => handleDisconnect(socket));
  socket.on("disconnect", () => handleDisconnect(socket));
});

function scheduleDisconnectDbRetry({ code, roomId, playerUserId, playerDbId, closeRoom, isHostLeaving, nextHost }) {
  let attempt = 0;
  const retry = async () => {
    attempt += 1;
    try {
      const liveRoom = rooms.get(code);
      const playerReconnected = Boolean(
        liveRoom && playerUserId && liveRoom.players.some((p) => p.userId === playerUserId && p.isOnline)
      );

      await prisma.$transaction(async (tx) => {
        if (playerDbId && !playerReconnected) {
          await tx.gamePlayer.update({
            where: { id: playerDbId },
            data: { isOnline: false, ...(isHostLeaving ? { isHost: false } : {}) },
          });
        }
        if (closeRoom && roomId && !liveRoom) {
          await tx.gameRoom.update({ where: { id: roomId }, data: { status: "CLOSED" } });
        } else if (isHostLeaving && nextHost && roomId && liveRoom && liveRoom.hostPlayerId === nextHost.id) {
          if (nextHost.dbId) {
            await tx.gamePlayer.update({ where: { id: nextHost.dbId }, data: { isHost: true } });
          }
          await tx.gameRoom.update({
            where: { id: roomId },
            data: { hostSocketId: nextHost.id, hostName: nextHost.displayName },
          });
        }
      });
    } catch (err) {
      console.error(`handleDisconnect background DB retry #${attempt} failed:`, err);
      if (attempt < 5) {
        setTimeout(retry, attempt * 3000).unref();
      }
    }
  };
  setTimeout(retry, 2000).unref();
}

async function handleDisconnect(socket) {
  if (socket.data.disconnecting) return;
  socket.data.disconnecting = true;
  try {
    const code = socket.data.roomCode;
    const playerId = socket.data.playerId;
    if (!code || !playerId || !rooms.has(code)) {
      socket.data.roomCode = null;
      socket.data.playerId = null;
      if (code) socket.leave(code);
      return;
    }

    const room = rooms.get(code);
    const player = room.players.find((p) => p.id === playerId);
    const remainingOnline = room.players.filter((p) => p.id !== playerId && p.isOnline);
    const isHostLeaving = room.hostPlayerId === playerId;
    const nextHost = remainingOnline[0] || null;
    const closeRoom = remainingOnline.length === 0;

    let dbSynced = !(room.dbId || player?.dbId);
    if (!dbSynced) {
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          await prisma.$transaction(async (tx) => {
            if (player?.dbId) {
              await tx.gamePlayer.update({
                where: { id: player.dbId },
                data: { isOnline: false, ...(isHostLeaving ? { isHost: false } : {}) },
              });
            }
            if (closeRoom && room.dbId) {
              await tx.gameRoom.update({
                where: { id: room.dbId },
                data: { status: "CLOSED" },
              });
            } else if (isHostLeaving && nextHost && room.dbId) {
              if (nextHost.dbId) {
                await tx.gamePlayer.update({
                  where: { id: nextHost.dbId },
                  data: { isHost: true },
                });
              }
              await tx.gameRoom.update({
                where: { id: room.dbId },
                data: { hostSocketId: nextHost.id, hostName: nextHost.displayName },
              });
            }
          });
          dbSynced = true;
          break;
        } catch (err) {
          console.error(`handleDisconnect DB transaction attempt #${attempt} failed:`, err);
          if (attempt < 3) {
            await new Promise((r) => setTimeout(r, attempt * 150));
          }
        }
      }
    }

    if (!dbSynced) {
      scheduleDisconnectDbRetry({
        code,
        roomId: room.dbId,
        playerUserId: player?.userId || socket.data.userId || null,
        playerDbId: player?.dbId || null,
        closeRoom,
        isHostLeaving,
        nextHost,
      });
    }

    socket.data.roomCode = null;
    socket.data.playerId = null;
    socket.leave(code);

    if (player) {
      player.isOnline = false;
    }

    if (closeRoom) {
      clearRoomTimers(room);
      rooms.delete(code);
      return;
    }

    if (isHostLeaving && nextHost) {
      room.hostPlayerId = nextHost.id;
      io.to(code).emit("room:notice", {
        message: `مدیریت اتاق به ${nextHost.displayName} منتقل شد.`,
      });
    }

    broadcastRoom(room);
  } finally {
    socket.data.disconnecting = false;
  }
}

let isCleaningStaleRooms = false;
setInterval(async () => {
  if (isCleaningStaleRooms) return;
  isCleaningStaleRooms = true;
  try {
    const cutoff = Date.now() - 45 * 60 * 1000;
    for (const [code, room] of rooms.entries()) {
      if (room.lastActivityAt < cutoff) {
        if (room.dbId) {
          try {
            await prisma.gameRoom.update({
              where: { id: room.dbId },
              data: { status: "CLOSED" },
            });
          } catch (err) {
            console.error("stale room DB close error:", err);
            continue;
          }
        }
        clearRoomTimers(room);
        rooms.delete(code);
      }
    }
  } finally {
    isCleaningStaleRooms = false;
  }
}, 10 * 60 * 1000);

server.listen(PORT, () => {
  console.log(`[VONAR Socket.IO] Real-time Name & Family server running on http://localhost:${PORT}`);
});
