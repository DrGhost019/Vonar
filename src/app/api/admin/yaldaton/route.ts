import { NextResponse } from "next/server";
import { HackathonStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";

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

  const body = await req.json();
  const { id, status, rubricScores, rawScore, multiplier, judgeNote, proposalApproved } = body;
  if (!id) {
    return NextResponse.json({ error: "شناسه شرکت‌کننده مشخص نیست" }, { status: 400 });
  }

  const existing = await prisma.hackathonEntry.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "مورد یافت نشد" }, { status: 404 });
  }

  const computedFromRubric =
    rubricScores && typeof rubricScores === "object"
      ? Object.values(rubricScores as Record<string, unknown>).reduce<number>(
          (sum, v) => sum + (typeof v === "number" ? v : Number(v) || 0),
          0
        )
      : null;
  const nextRaw =
    typeof rawScore === "number"
      ? rawScore
      : computedFromRubric !== null
      ? computedFromRubric
      : existing.rawScore;
  const nextMult = typeof multiplier === "number" ? multiplier : existing.multiplier;
  const nextFinal =
    typeof nextRaw === "number" ? Number((nextRaw * nextMult).toFixed(2)) : existing.finalScore;

  const updated = await prisma.hackathonEntry.update({
    where: { id },
    data: {
      status: status && Object.values(HackathonStatus).includes(status) ? status : existing.status,
      rubricScores: rubricScores !== undefined ? rubricScores : existing.rubricScores ?? undefined,
      rawScore: nextRaw,
      multiplier: nextMult,
      finalScore: nextFinal,
      judgeNote: typeof judgeNote === "string" ? judgeNote : existing.judgeNote,
      proposalApproved:
        typeof proposalApproved === "boolean" ? proposalApproved : existing.proposalApproved,
    },
  });

  return NextResponse.json({ ok: true, entry: updated });
}
