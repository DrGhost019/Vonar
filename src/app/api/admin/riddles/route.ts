import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logAdminAction } from "@/lib/audit";
import { getClientIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "دسترسی غیرمجاز" }, { status: 401 });

  const [riddles, scores] = await Promise.all([
    prisma.riddle.findMany({ orderBy: { orderIndex: "asc" } }),
    prisma.riddleScore.findMany({
      orderBy: [{ totalPoints: "desc" }, { totalTimeMs: "asc" }],
      include: { user: { select: { displayName: true, phone: true } } },
    }),
  ]);

  return NextResponse.json({ riddles, scores });
}

const createSchema = z.object({
  question: z.string().trim().min(5),
  acceptedAnswers: z.array(z.string().trim().min(1)).min(1),
  hint: z.string().optional(),
  points: z.number().int().min(1).max(100).default(10),
  timeLimitSec: z.number().int().min(15).max(300).default(60),
  orderIndex: z.number().int().min(1).default(1),
  isTieBreaker: z.boolean().default(false),
});

export async function POST(req: Request) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "دسترسی غیرمجاز" }, { status: 401 });

  const parsed = createSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "اطلاعات چیستان کامل نیست." }, { status: 400 });
  }

  const riddle = await prisma.riddle.create({ data: parsed.data });

  await logAdminAction({
    adminId: admin.adminId,
    action: "RIDDLE_CREATED",
    targetType: "Riddle",
    targetId: riddle.id,
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ ok: true, riddle });
}

export async function DELETE(req: Request) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "دسترسی غیرمجاز" }, { status: 401 });

  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "شناسه چیستان مشخص نیست" }, { status: 400 });

  await prisma.riddle.delete({ where: { id } });

  await logAdminAction({
    adminId: admin.adminId,
    action: "RIDDLE_DELETED",
    targetType: "Riddle",
    targetId: id,
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ ok: true });
}
