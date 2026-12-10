import { NextResponse } from "next/server";
import { HackathonStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { getTopicByNumber } from "@/lib/yaldaton-data";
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
  const { id, status, rubricScores, judgeNote, proposalApproved } = body;
  if (!id || typeof id !== "string") {
    return NextResponse.json({ error: "شناسه شرکت‌کننده مشخص نیست" }, { status: 400 });
  }

  if (status === HackathonStatus.WINNER && admin.role !== "SUPER_ADMIN") {
    return NextResponse.json(
      { error: "ثبت نهایی برنده (WINNER) فقط توسط مدیر ارشد و از بخش قرعه‌کشی مجاز است." },
      { status: 403 }
    );
  }

  const existing = await prisma.hackathonEntry.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "مورد یافت نشد" }, { status: 404 });
  }

  const topic = getTopicByNumber(existing.topicNumber);
  if (!topic) {
    return NextResponse.json({ error: "موضوع پروژه معتبر نیست." }, { status: 400 });
  }
  const serverMultiplier = topic.multiplier;

  if (!rubricScores || typeof rubricScores !== "object" || Array.isArray(rubricScores)) {
    return NextResponse.json(
      { error: "ارسال نمرات کامل معیارهای داوری (Rubric) الزامی است." },
      { status: 400 }
    );
  }

  const validatedRubric: Record<string, number> = {};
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

  const nextRaw = Number(Math.min(100, sum).toFixed(2));
  const nextFinal = Number((nextRaw * serverMultiplier).toFixed(2));
  const nextStatus =
    status && Object.values(HackathonStatus).includes(status) ? status : existing.status;
  const nextProposalApproved =
    typeof proposalApproved === "boolean" ? proposalApproved : existing.proposalApproved;

  const updated = await prisma.$transaction(async (tx) => {
    const entry = await tx.hackathonEntry.update({
      where: { id },
      data: {
        status: nextStatus,
        rawScore: nextRaw,
        multiplier: serverMultiplier,
        finalScore: nextFinal,
        rubricScores: validatedRubric,
        judgeNote: typeof judgeNote === "string" ? judgeNote.trim().slice(0, 1000) : existing.judgeNote,
        proposalApproved: nextProposalApproved,
      },
    });

    await tx.adminActivityLog.create({
      data: {
        adminId: admin.adminId,
        action: "YALDATON_EVALUATED",
        targetType: "HackathonEntry",
        targetId: id,
        details: {
          before: {
            status: existing.status,
            rawScore: existing.rawScore,
            multiplier: existing.multiplier,
            finalScore: existing.finalScore,
            proposalApproved: existing.proposalApproved,
          },
          after: {
            status: entry.status,
            rawScore: entry.rawScore,
            multiplier: entry.multiplier,
            finalScore: entry.finalScore,
            rubricScores: validatedRubric,
            proposalApproved: entry.proposalApproved,
          },
        },
        ipAddress: getClientIp(req),
      },
    });

    return entry;
  });

  return NextResponse.json({ ok: true, entry: updated });
}
