import { NextResponse } from "next/server";
import crypto from "crypto";
import { getAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logAdminAction } from "@/lib/audit";
import { getClientIp } from "@/lib/rate-limit";

export async function POST(req: Request) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "دسترسی غیرمجاز" }, { status: 401 });

  const body = await req.json();
  const action = body?.action;

  if (action === "draw_photo_winner") {
    const eligible = await prisma.photoContestEntry.findMany({
      where: { isEligible: true },
      include: {
        user: { select: { id: true, displayName: true, phone: true } },
        submission: { select: { id: true, title: true, imageUrl: true } },
      },
    });

    if (eligible.length === 0) {
      return NextResponse.json(
        { error: "هیچ شرکت‌کننده واجد شرایطی (عکس تأییدشده) برای قرعه‌کشی وجود ندارد." },
        { status: 400 }
      );
    }

    const picked = eligible[crypto.randomInt(0, eligible.length)];

    await prisma.$transaction([
      prisma.photoContestEntry.updateMany({ data: { isWinner: false, drawnAt: null } }),
      prisma.photoContestEntry.update({
        where: { id: picked.id },
        data: { isWinner: true, drawnAt: new Date() },
      }),
    ]);

    await logAdminAction({
      adminId: admin.adminId,
      action: "PHOTO_LOTTERY_DRAWN",
      targetType: "PhotoContestEntry",
      targetId: picked.id,
      details: {
        winnerName: picked.user.displayName,
        eligiblePoolSize: eligible.length,
      },
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ ok: true, winner: picked, poolSize: eligible.length });
  }

  if (action === "finalize_riddle_winner") {
    const top = await prisma.riddleScore.findFirst({
      orderBy: [{ totalPoints: "desc" }, { totalTimeMs: "asc" }, { updatedAt: "asc" }],
      include: { user: { select: { displayName: true, phone: true } } },
    });

    if (!top) {
      return NextResponse.json({ error: "هیچ امتیازی در مسابقه چیستان ثبت نشده است." }, { status: 400 });
    }

    await prisma.$transaction([
      prisma.riddleScore.updateMany({ data: { isWinner: false } }),
      prisma.riddleScore.update({ where: { id: top.id }, data: { isWinner: true } }),
      prisma.contestSetting.upsert({
        where: { key: "riddle_scores_locked" },
        update: { value: "true" },
        create: { key: "riddle_scores_locked", value: "true", label: "قفل شدن جدول امتیازات چیستان" },
      }),
    ]);

    await logAdminAction({
      adminId: admin.adminId,
      action: "RIDDLE_WINNER_FINALIZED",
      targetType: "RiddleScore",
      targetId: top.id,
      details: { winnerName: top.user.displayName, totalPoints: top.totalPoints },
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ ok: true, winner: top });
  }

  return NextResponse.json({ error: "عملیات نامعتبر است." }, { status: 400 });
}
