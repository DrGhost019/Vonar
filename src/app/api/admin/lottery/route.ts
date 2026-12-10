import { NextResponse } from "next/server";
import crypto from "crypto";
import { HackathonStatus } from "@prisma/client";
import { getAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getClientIp } from "@/lib/rate-limit";

export async function POST(req: Request) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "دسترسی غیرمجاز" }, { status: 401 });
  if (admin.role !== "SUPER_ADMIN") {
    return NextResponse.json(
      { error: "اجرای قرعه‌کشی و ثبت برنده فقط برای مدیر ارشد مجاز است." },
      { status: 403 }
    );
  }

  const body = await req.json();
  const action = body?.action;

  if (action === "draw_photo_winner") {
    const eligible = await prisma.photoContestEntry.findMany({
      where: { isEligible: true },
      include: {
        user: { select: { id: true, displayName: true, username: true, email: true } },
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
      prisma.adminActivityLog.create({
        data: {
          adminId: admin.adminId,
          action: "PHOTO_LOTTERY_DRAWN",
          targetType: "PhotoContestEntry",
          targetId: picked.id,
          details: { winnerName: picked.user.displayName, eligiblePoolSize: eligible.length },
          ipAddress: getClientIp(req),
        },
      }),
    ]);

    return NextResponse.json({ ok: true, winner: picked, poolSize: eligible.length });
  }

  if (action === "finalize_riddle_winner" || action === "finalize_yaldaton_winner") {
    const top = await prisma.hackathonEntry.findFirst({
      where: {
        status: { in: [HackathonStatus.APPROVED, HackathonStatus.SUBMITTED, HackathonStatus.WINNER] },
        repoUrl: { not: null },
        finalScore: { not: null },
        OR: [
          { topicNumber: { not: 8 } },
          { topicNumber: 8, proposalApproved: true },
        ],
      },
      orderBy: [{ finalScore: "desc" }, { submittedAt: "asc" }],
      include: { user: { select: { displayName: true, username: true, email: true } } },
    });

    if (!top) {
      return NextResponse.json(
        { error: "هیچ پروژه داوری‌شده و واجد شرایطی برای انتخاب برنده یلداتون وجود ندارد." },
        { status: 400 }
      );
    }

    await prisma.$transaction([
      prisma.hackathonEntry.updateMany({
        where: { status: HackathonStatus.WINNER },
        data: { status: HackathonStatus.APPROVED },
      }),
      prisma.hackathonEntry.update({
        where: { id: top.id },
        data: { status: HackathonStatus.WINNER },
      }),
      prisma.adminActivityLog.create({
        data: {
          adminId: admin.adminId,
          action: "YALDATON_WINNER_FINALIZED",
          targetType: "HackathonEntry",
          targetId: top.id,
          details: { winnerName: top.user.displayName, finalScore: top.finalScore },
          ipAddress: getClientIp(req),
        },
      }),
    ]);

    return NextResponse.json({ ok: true, winner: top });
  }

  return NextResponse.json({ error: "عملیات نامعتبر است." }, { status: 400 });
}
