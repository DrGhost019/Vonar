import { NextResponse } from "next/server";
import { HackathonStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { logAdminAction } from "@/lib/audit";
import { getClientIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "دسترسی غیرمجاز" }, { status: 401 });
  }

  const entries = await prisma.hackathonEntry.findMany({
    orderBy: [{ finalScore: "desc" }, { createdAt: "desc" }],
    include: {
      user: {
        select: {
          displayName: true,
          username: true,
          email: true,
        },
      },
    },
  });

  return NextResponse.json({ entries });
}

export async function PATCH(req: Request) {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "دسترسی غیرمجاز" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const { id, status, rubricScores, rawScore, multiplier, judgeNote, proposalApproved } = body;
  if (!id) {
    return NextResponse.json({ error: "شناسه شرکت‌کننده مشخص نیست" }, { status: 400 });
  }

  const existing = await prisma.hackathonEntry.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "مورد یافت نشد" }, { status: 404 });
  }

  const nextRaw = typeof rawScore === "number" ? rawScore : existing.rawScore;
  const nextMult = typeof multiplier === "number" ? multiplier : existing.multiplier;
  const nextFinal =
    typeof nextRaw === "number" ? Number((nextRaw * nextMult).toFixed(2)) : existing.finalScore;

  const nextRubric: Prisma.InputJsonValue | undefined =
    rubricScores && typeof rubricScores === "object" && !Array.isArray(rubricScores)
      ? (rubricScores as Prisma.InputJsonValue)
      : existing.rubricScores !== null
      ? (existing.rubricScores as Prisma.InputJsonValue)
      : undefined;

  const nextStatus =
    status && Object.values(HackathonStatus).includes(status) ? status : existing.status;

  const updated = await prisma.hackathonEntry.update({
    where: { id },
    data: {
      status: nextStatus,
      rubricScores: nextRubric,
      rawScore: nextRaw,
      multiplier: nextMult,
      finalScore: nextFinal,
      judgeNote: typeof judgeNote === "string" ? judgeNote : existing.judgeNote,
      proposalApproved:
        typeof proposalApproved === "boolean" ? proposalApproved : existing.proposalApproved,
    },
  });

  await logAdminAction({
    adminId: admin.adminId,
    action: "YALDATON_EVALUATED",
    targetType: "HackathonEntry",
    targetId: updated.id,
    details: { status: nextStatus, finalScore: nextFinal },
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ ok: true, entry: updated });
}
