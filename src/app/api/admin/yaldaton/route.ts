import { NextResponse } from "next/server";
import { HackathonStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { getTopicByNumber } from "@/lib/yaldaton-data";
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

  const body = await req.json();
  const { id, status, rawScore, rubricScores, judgeNote, proposalApproved } = body;
  if (!id || typeof id !== "string") {
    return NextResponse.json({ error: "شناسه شرکت‌کننده مشخص نیست" }, { status: 400 });
  }

  const existing = await prisma.hackathonEntry.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "مورد یافت نشد" }, { status: 404 });
  }

  const topic = getTopicByNumber(existing.topicNumber);
  const serverMultiplier = topic ? topic.multiplier : existing.multiplier;

  let nextRaw: number | null = existing.rawScore;
  let validatedRubric: Record<string, number> | undefined;

  if (rubricScores && typeof rubricScores === "object" && !Array.isArray(rubricScores) && topic) {
    validatedRubric = {};
    let sum = 0;
    for (const item of topic.rubric) {
      const val = Number((rubricScores as Record<string, unknown>)[item.criterion] ?? 0);
      if (!Number.isFinite(val) || val < 0 || val > item.points) {
        return NextResponse.json(
          { error: `امتیاز معیار «${item.criterion}» باید بین ۰ تا ${item.points} باشد.` },
          { status: 400 }
        );
      }
      const rounded = Number(val.toFixed(2));
      validatedRubric[item.criterion] = rounded;
      sum += rounded;
    }
    nextRaw = Number(Math.min(100, sum).toFixed(2));
  } else if (typeof rawScore === "number" && Number.isFinite(rawScore)) {
    if (rawScore < 0 || rawScore > 100) {
      return NextResponse.json({ error: "امتیاز خام باید بین ۰ تا ۱۰۰ باشد." }, { status: 400 });
    }
    nextRaw = Number(rawScore.toFixed(2));
  }

  const nextFinal =
    typeof nextRaw === "number"
      ? Number((nextRaw * serverMultiplier).toFixed(2))
      : existing.finalScore;

  const nextStatus =
    status && Object.values(HackathonStatus).includes(status) ? status : existing.status;
  const nextProposalApproved =
    typeof proposalApproved === "boolean" ? proposalApproved : existing.proposalApproved;

  const updated = await prisma.hackathonEntry.update({
    where: { id },
    data: {
      status: nextStatus,
      rawScore: nextRaw,
      multiplier: serverMultiplier,
      finalScore: nextFinal,
      ...(validatedRubric ? { rubricScores: validatedRubric } : {}),
      judgeNote: typeof judgeNote === "string" ? judgeNote.trim().slice(0, 1000) : existing.judgeNote,
      proposalApproved: nextProposalApproved,
    },
  });

  await logAdminAction({
    adminId: admin.adminId,
    action: "YALDATON_EVALUATED",
    targetType: "HackathonEntry",
    targetId: id,
    details: {
      before: { status: existing.status, rawScore: existing.rawScore, finalScore: existing.finalScore },
      after: { status: updated.status, rawScore: updated.rawScore, finalScore: updated.finalScore },
    },
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ ok: true, entry: updated });
}
