import http from "http";
import { Server } from "socket.io";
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

function normalizePersian(input = "") {
  return String(input)
    .trim()
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/ة/g, "ه")
    .replace(/أ|إ|آ/g, "ا")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ی")
    .replace(/[\u064B-\u065F\u0670\u200C]/g, " ")
    .replace(/\s+/g, " ")
    .toLowerCase();
}

function generateRoomCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

// In-memory active rooms state for low-latency real-time gameplay
// Persisted to PostgreSQL (game_rooms, game_players, game_rounds, game_answers)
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
    roundEndsAt: room.roundEndsAt,
    players: room.players.map((p) => ({
      id: p.id,
      displayName: p.displayName,
      isHost: p.id === room.hostPlayerId,
      isOnline: p.isOnline,
      totalScore: p.totalScore,
      submittedCurrentRound: room.submittedPlayerIds.has(p.id),
    })),
    lastRoundResult: room.lastRoundResult,
  };
}

function broadcastRoom(room) {
  io.to(room.code).emit("room:state", serializeRoom(room));
}

async function finishRound(room) {
  if (room.status !== "PLAYING") return;
  if (room.timer) {
    clearTimeout(room.timer);
    room.timer = null;
  }

  room.status = "SCORING";
  const letterNorm = normalizePersian(room.currentLetter);

  // Count normalized answers per category across all players to detect duplicates
  const categoryCounts = {};
  for (const cat of room.categories) {
    categoryCounts[cat] = new Map();
  }

  for (const player of room.players) {
    const answers = room.currentAnswers.get(player.id) || {};
    for (const cat of room.categories) {
      const raw = (answers[cat] || "").trim();
      const norm = normalizePersian(raw);
      const startsWithLetter = norm.length >= 2 && norm.startsWith(letterNorm);
      if (startsWithLetter) {
        const count = categoryCounts[cat].get(norm) || 0;
        categoryCounts[cat].set(norm, count + 1);
      }
    }
  }

  const playerResults = [];
  const dbAnswerRows = [];

  for (const player of room.players) {
    const answers = room.currentAnswers.get(player.id) || {};
    let roundScore = 0;
    const details = {};

    for (const cat of room.categories) {
      const raw = (answers[cat] || "").trim();
      const norm = normalizePersian(raw);
      const isValid = norm.length >= 2 && norm.startsWith(letterNorm);
      const count = isValid ? categoryCounts[cat].get(norm) || 0 : 0;
      const isUnique = isValid && count === 1;
      const score = !isValid ? 0 : isUnique ? 10 : 5;

      roundScore += score;
      details[cat] = { text: raw, isValid, isUnique, score };

      if (room.currentRoundDbId && player.dbId) {
        dbAnswerRows.push({
          roundId: room.currentRoundDbId,
          playerId: player.dbId,
          category: cat,
          answerText: raw,
          isValid,
          isUnique,
          score,
        });
      }
    }

    player.totalScore += roundScore;
    playerResults.push({
      playerId: player.id,
      displayName: player.displayName,
      roundScore,
      totalScore: player.totalScore,
      details,
    });
  }

  playerResults.sort((a, b) => b.totalScore - a.totalScore);

  room.lastRoundResult = {
    roundNumber: room.currentRound,
    letter: room.currentLetter,
    results: playerResults,
  };

  if (room.currentRound >= room.totalRounds) {
    room.status = "FINISHED";
  }

  // Persist round results asynchronously
  try {
    if (room.dbId) {
      await prisma.gameRoom.update({
        where: { id: room.dbId },
        data: { status: room.status === "FINISHED" ? "FINISHED" : "SCORING" },
      });
    }
    if (room.currentRoundDbId) {
      await prisma.gameRound.update({
        where: { id: room.currentRoundDbId },
        data: { endedAt: new Date() },
      });
    }
    if (dbAnswerRows.length > 0) {
      await prisma.gameAnswer.createMany({ data: dbAnswerRows, skipDuplicates: true });
    }
    for (const p of room.players) {
      if (p.dbId) {
        await prisma.gamePlayer.update({
          where: { id: p.dbId },
          data: { totalScore: p.totalScore },
        });
      }
    }
  } catch (err) {
    console.error("Error persisting round:", err);
  }

  broadcastRoom(room);
}

async function startNextRound(room) {
  room.currentRound += 1;
  const available = PERSIAN_LETTERS.filter((l) => !room.usedLetters.has(l));
  const pool = available.length > 0 ? available : PERSIAN_LETTERS;
  const letter = pool[Math.floor(Math.random() * pool.length)];
  room.usedLetters.add(letter);

  room.currentLetter = letter;
  room.status = "PLAYING";
  room.currentAnswers = new Map();
  room.submittedPlayerIds = new Set();
  room.roundEndsAt = Date.now() + room.roundDurationSec * 1000;

  try {
    if (room.dbId) {
      await prisma.gameRoom.update({
        where: { id: room.dbId },
        data: { status: "PLAYING", currentRound: room.currentRound },
      });
      const dbRound = await prisma.gameRound.create({
        data: {
          roomId: room.dbId,
          roundNumber: room.currentRound,
          letter,
        },
      });
      room.currentRoundDbId = dbRound.id;
    }
  } catch (err) {
    console.error("Error creating round in DB:", err);
  }

  if (room.timer) clearTimeout(room.timer);
  room.timer = setTimeout(() => {
    finishRound(room);
  }, room.roundDurationSec * 1000);

  broadcastRoom(room);
}

io.on("connection", (socket) => {
  socket.on("room:create", async (payload, cb) => {
    try {
      const displayName = String(payload?.displayName || "").trim().slice(0, 30);
      if (displayName.length < 2) {
        return cb?.({ error: "لطفاً نام نمایشی معتبر (حداقل ۲ حرف) وارد کنید." });
      }

      const totalRounds = Math.min(10, Math.max(1, Number(payload?.totalRounds) || 5));
      const roundDurationSec = Math.min(120, Math.max(60, Number(payload?.roundDurationSec) || 90));
      const categories =
        Array.isArray(payload?.categories) && payload.categories.length >= 3
          ? payload.categories.slice(0, 10).map((c) => String(c).trim())
          : DEFAULT_CATEGORIES;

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
        currentRoundDbId: null,
        roundEndsAt: null,
        usedLetters: new Set(),
        currentAnswers: new Map(),
        submittedPlayerIds: new Set(),
        lastRoundResult: null,
        timer: null,
        lastActivityAt: Date.now(),
        players: [
          {
            id: playerId,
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
    }
  });

  socket.on("room:join", async (payload, cb) => {
    try {
      const displayName = String(payload?.displayName || "").trim().slice(0, 30);
      const code = String(payload?.code || "").trim().toUpperCase();
      if (displayName.length < 2) {
        return cb?.({ error: "لطفاً نام نمایشی خود را وارد کنید." });
      }

      const room = rooms.get(code);
      if (!room) {
        return cb?.({ error: "اتاقی با این کد پیدا نشد. کد اتاق را دوباره بررسی کنید." });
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

      room.players.push({
        id: playerId,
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
    }
  });

  socket.on("game:start", async (_, cb) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room) return cb?.({ error: "اتاق یافت نشد." });
    if (room.hostPlayerId !== socket.data.playerId) {
      return cb?.({ error: "فقط میزبان می‌تواند بازی را شروع کند." });
    }
    const onlinePlayers = room.players.filter((p) => p.isOnline);
    if (onlinePlayers.length < 2) {
      return cb?.({ error: "برای شروع بازی حداقل ۲ بازیکن آنلاین لازم است." });
    }
    room.lastActivityAt = Date.now();
    await startNextRound(room);
    cb?.({ ok: true });
  });

  socket.on("game:submit", async (payload, cb) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.status !== "PLAYING") {
      return cb?.({ error: "در حال حاضر دور فعالی برای ثبت پاسخ وجود ندارد." });
    }
    const playerId = socket.data.playerId;
    room.currentAnswers.set(playerId, payload?.answers || {});
    room.submittedPlayerIds.add(playerId);
    room.lastActivityAt = Date.now();

    const onlineCount = room.players.filter((p) => p.isOnline).length;
    if (room.submittedPlayerIds.size >= onlineCount) {
      await finishRound(room);
    } else {
      broadcastRoom(room);
    }
    cb?.({ ok: true });
  });

  socket.on("game:next-round", async (_, cb) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room) return cb?.({ error: "اتاق یافت نشد." });
    if (room.hostPlayerId !== socket.data.playerId) {
      return cb?.({ error: "فقط میزبان می‌تواند دور بعدی را آغاز کند." });
    }
    if (room.currentRound >= room.totalRounds) {
      room.status = "FINISHED";
      broadcastRoom(room);
      return cb?.({ ok: true });
    }
    room.lastActivityAt = Date.now();
    await startNextRound(room);
    cb?.({ ok: true });
  });

  socket.on("game:restart", async (_, cb) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room) return cb?.({ error: "اتاق یافت نشد." });
    if (room.hostPlayerId !== socket.data.playerId) {
      return cb?.({ error: "فقط میزبان می‌تواند بازی را مجدد شروع کند." });
    }
    room.status = "WAITING";
    room.currentRound = 0;
    room.currentLetter = null;
    room.lastRoundResult = null;
    room.usedLetters.clear();
    room.players.forEach((p) => {
      p.totalScore = 0;
    });
    room.lastActivityAt = Date.now();
    broadcastRoom(room);
    cb?.({ ok: true });
  });

  socket.on("room:leave", () => handleDisconnect(socket));
  socket.on("disconnect", () => handleDisconnect(socket));
});

async function handleDisconnect(socket) {
  const code = socket.data.roomCode;
  const playerId = socket.data.playerId;
  if (!code || !rooms.has(code)) return;

  const room = rooms.get(code);
  const player = room.players.find((p) => p.id === playerId);
  if (player) {
    player.isOnline = false;
  }

  const remainingOnline = room.players.filter((p) => p.isOnline);
  if (remainingOnline.length === 0) {
    if (room.timer) clearTimeout(room.timer);
    rooms.delete(code);
    if (room.dbId) {
      prisma.gameRoom
        .update({ where: { id: room.dbId }, data: { status: "CLOSED" } })
        .catch(() => {});
    }
    return;
  }

  // Host Handoff (Section 3.5 important note)
  if (room.hostPlayerId === playerId) {
    room.hostPlayerId = remainingOnline[0].id;
    io.to(code).emit("room:notice", {
      message: `مدیریت اتاق به ${remainingOnline[0].displayName} منتقل شد.`,
    });
  }

  broadcastRoom(room);
}

// Cleanup inactive rooms every 10 minutes (Section 12)
setInterval(() => {
  const cutoff = Date.now() - 45 * 60 * 1000;
  for (const [code, room] of rooms.entries()) {
    if (room.lastActivityAt < cutoff) {
      if (room.timer) clearTimeout(room.timer);
      rooms.delete(code);
      if (room.dbId) {
        prisma.gameRoom
          .update({ where: { id: room.dbId }, data: { status: "CLOSED" } })
          .catch(() => {});
      }
    }
  }
}, 10 * 60 * 1000);

server.listen(PORT, () => {
  console.log(`[VONAR Socket.IO] Real-time Name & Family server running on http://localhost:${PORT}`);
});
