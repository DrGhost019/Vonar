import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getUserSession } from "@/lib/auth";
import { normalizePersian } from "@/lib/persian";
import { getContestSettingsMap } from "@/lib/settings";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const answerSchema = z.object({
  riddleId: z.string().min(1),
  answerText: z.string().trim().max(120),
  responseMs: z.number().int().min(0).max(600000).optional(),
});

export async function GET() {
  try {
    const session = await getUserSession();
    const settings = await getContestSettingsMap();

    const riddles = await prisma.riddle.findMany({
      where: { isActive: true, isTieBreaker: false },
      orderBy: { orderIndex: "asc" },
      select: {
        id: true,
        question: true,
        hint: true,
        points: true,
        timeLimitSec: true,
        orderIndex: true,
      },
    });

    // Public Leaderboard — NEVER expose phone numbers
    const topScores = await prisma.riddleScore.findMany({
      orderBy: [{ totalPoints: "desc" }, { totalTimeMs: "asc" }, { updatedAt: "asc" }],
      take: 50,
      select: {
        totalPoints: true,
        correctCount: true,
        answeredCount: true,
        isWinner: true,
        user: { select: { displayName: true } },
      },
    });

    let myAnswers: Array<{
      riddleId: string;
      submittedText: string;
      isCorrect: boolean;
      pointsAwarded: number;
    }> = [];
    let myScore: { totalPoints: number; correctCount: number; answeredCount: number } | null = null;

    if (session) {
      myAnswers = await prisma.riddleAnswer.findMany({
        where: { userId: session.userId },
        select: {
          riddleId: true,
          submittedText: true,
          isCorrect: true,
          pointsAwarded: true,
        },
      });
      myScore = await prisma.riddleScore.findUnique({
        where: { userId: session.userId },
        select: { totalPoints: true, correctCount: true, answeredCount: true },
      });
    }

    return NextResponse.json({
      riddles,
      myAnswers,
      myScore,
      leaderboard: topScores.map((row, idx) => ({
        rank: idx + 1,
        displayName: row.user.displayName,
        correctCount: row.correctCount,
        totalPoints: row.totalPoints,
        isWinner: settings.winners_announced === "true" ? row.isWinner : false,
      })),
      contest: {
        isActive: settings.riddle_contest_active !== "false",
        isLocked: settings.riddle_scores_locked === "true",
        endAt: settings.riddle_contest_end_at || null,
        rules: settings.riddle_contest_rules || "",
      },
    });
  } catch (err) {
    console.error("GET /api/riddles error:", err);
    return NextResponse.json({ error: "خطا در بارگذاری مسابقه چیستان" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`riddle-answer:${ip}`, 40, 10 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json({ error: "درخواست‌های شما بیش از حد مجاز است." }, { status: 429 });
    }

    const session = await getUserSession();
    if (!session) {
      return NextResponse.json(
        { error: "برای ثبت پاسخ ابتدا وارد حساب کاربری خود شوید." },
        { status: 401 }
      );
    }

    const settings = await getContestSettingsMap();
    if (settings.riddle_contest_active === "false" || settings.riddle_scores_locked === "true") {
      return NextResponse.json(
        { error: "مسابقه چیستان در حال حاضر بسته یا قفل شده است." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const parsed = answerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "پاسخ ارسالی نامعتبر است." }, { status: 400 });
    }

    const riddle = await prisma.riddle.findUnique({
      where: { id: parsed.data.riddleId },
    });
    if (!riddle || !riddle.isActive) {
      return NextResponse.json({ error: "این چیستان یافت نشد." }, { status: 404 });
    }

    // Prevent duplicate scoring for the same riddle
    const alreadyAnswered = await prisma.riddleAnswer.findUnique({
      where: {
        userId_riddleId: {
          userId: session.userId,
          riddleId: riddle.id,
        },
      },
    });
    if (alreadyAnswered) {
      return NextResponse.json(
        { error: "شما قبلاً به این چیستان پاسخ داده‌اید و پاسخ قابل تغییر نیست." },
        { status: 409 }
      );
    }

    const normalizedSubmitted = normalizePersian(parsed.data.answerText);
    const isCorrect =
      normalizedSubmitted.length > 0 &&
      riddle.acceptedAnswers.some(
        (ans) => normalizePersian(ans) === normalizedSubmitted
      );

    const pointsAwarded = isCorrect ? riddle.points : 0;
    const responseMs = parsed.data.responseMs ?? 0;

    await prisma.$transaction(async (tx) => {
      await tx.riddleAnswer.create({
        data: {
          userId: session.userId,
          riddleId: riddle.id,
          submittedText: parsed.data.answerText || "(بدون پاسخ)",
          isCorrect,
          pointsAwarded,
          responseMs,
        },
      });

      await tx.riddleScore.upsert({
        where: { userId: session.userId },
        update: {
          totalPoints: { increment: pointsAwarded },
          correctCount: { increment: isCorrect ? 1 : 0 },
          answeredCount: { increment: 1 },
          totalTimeMs: { increment: responseMs },
        },
        create: {
          userId: session.userId,
          totalPoints: pointsAwarded,
          correctCount: isCorrect ? 1 : 0,
          answeredCount: 1,
          totalTimeMs: responseMs,
        },
      });
    });

    return NextResponse.json({
      ok: true,
      isCorrect,
      pointsAwarded,
      message: isCorrect
        ? `آفرین! پاسخ درست بود و +${pointsAwarded} امتیاز گرفتی.`
        : "متأسفانه پاسخ اشتباه بود (۰ امتیاز). بریم سراغ چیستان بعدی!",
    });
  } catch (err) {
    console.error("POST /api/riddles error:", err);
    return NextResponse.json({ error: "خطا در ثبت پاسخ چیستان" }, { status: 500 });
  }
}
