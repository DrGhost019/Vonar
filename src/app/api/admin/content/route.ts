import { NextResponse } from "next/server";
import { PoemCategory, FactCategory } from "@prisma/client";
import { getAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logAdminAction } from "@/lib/audit";
import { getClientIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "دسترسی غیرمجاز" }, { status: 401 });

  const [poems, facts] = await Promise.all([
    prisma.poem.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.yaldaFact.findMany({ orderBy: { createdAt: "desc" } }),
  ]);
  return NextResponse.json({ poems, facts });
}

export async function POST(req: Request) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "دسترسی غیرمجاز" }, { status: 401 });

  const body = await req.json();
  if (body.kind === "poem") {
    const created = await prisma.poem.create({
      data: {
        title: String(body.title || "").trim(),
        poet: String(body.poet || "حافظ شیرازی").trim(),
        category: (body.category as PoemCategory) || PoemCategory.HAFEZ,
        content: String(body.content || "").trim(),
        interpretation: body.interpretation ? String(body.interpretation).trim() : null,
        ghazalNumber: body.ghazalNumber ? Number(body.ghazalNumber) : null,
      },
    });
    await logAdminAction({
      adminId: admin.adminId,
      action: "POEM_CREATED",
      targetType: "Poem",
      targetId: created.id,
      ipAddress: getClientIp(req),
    });
    return NextResponse.json({ ok: true, item: created });
  }

  if (body.kind === "fact") {
    const created = await prisma.yaldaFact.create({
      data: {
        title: String(body.title || "").trim(),
        category: (body.category as FactCategory) || FactCategory.HISTORY,
        content: String(body.content || "").trim(),
        answer: body.answer ? String(body.answer).trim() : null,
      },
    });
    await logAdminAction({
      adminId: admin.adminId,
      action: "FACT_CREATED",
      targetType: "YaldaFact",
      targetId: created.id,
      ipAddress: getClientIp(req),
    });
    return NextResponse.json({ ok: true, item: created });
  }

  return NextResponse.json({ error: "نوع محتوا نامعتبر است" }, { status: 400 });
}

export async function DELETE(req: Request) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "دسترسی غیرمجاز" }, { status: 401 });

  const url = new URL(req.url);
  const kind = url.searchParams.get("kind");
  const id = url.searchParams.get("id");
  if (!id || !kind) return NextResponse.json({ error: "پارامتر ناقص است" }, { status: 400 });

  if (kind === "poem") {
    await prisma.poem.delete({ where: { id } });
  } else if (kind === "fact") {
    await prisma.yaldaFact.delete({ where: { id } });
  }

  await logAdminAction({
    adminId: admin.adminId,
    action: "CONTENT_DELETED",
    targetType: kind,
    targetId: id,
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ ok: true });
}
