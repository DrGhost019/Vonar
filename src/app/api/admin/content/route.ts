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

  const [poems, facts, cards] = await Promise.all([
    prisma.poem.findMany({
      where: { category: { not: PoemCategory.HAFEZ_FORTUNE } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.yaldaFact.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.greetingCard.findMany({ orderBy: { createdAt: "desc" } }),
  ]);
  return NextResponse.json({ poems, facts, cards });
}

export async function POST(req: Request) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "دسترسی غیرمجاز" }, { status: 401 });
  if (admin.role !== "SUPER_ADMIN") return NextResponse.json({ error: "تغییر محتوا فقط برای مدیر ارشد مجاز است." }, { status: 403 });

  const body = await req.json();

  if (body.kind === "poem") {
    const title = String(body.title || "").trim();
    const content = String(body.content || "").trim();
    const category = body.category as PoemCategory;
    if (!title || !content) {
      return NextResponse.json({ error: "عنوان و متن شعر الزامی است." }, { status: 400 });
    }
    if (!category || category === PoemCategory.HAFEZ_FORTUNE || !Object.values(PoemCategory).includes(category)) {
      return NextResponse.json({ error: "دسته‌بندی شعر نامعتبر است." }, { status: 400 });
    }

    const created = await prisma.poem.create({
      data: {
        title,
        poet: String(body.poet || "شاعر ناشناس").trim(),
        category,
        content,
        interpretation: body.interpretation ? String(body.interpretation).trim() : null,
        ghazalNumber: body.ghazalNumber ? Number(body.ghazalNumber) : null,
      },
    });
    await logAdminAction({
      adminId: admin.adminId,
      action: "POEM_CREATED",
      targetType: "Poem",
      targetId: created.id,
      details: { title: created.title, category: created.category },
      ipAddress: getClientIp(req),
    });
    return NextResponse.json({ ok: true, item: created });
  }

  if (body.kind === "fact") {
    const title = String(body.title || "").trim();
    const content = String(body.content || "").trim();
    const category = body.category as FactCategory;
    if (!title || !content) {
      return NextResponse.json({ error: "عنوان و متن دانستنی/چیستان الزامی است." }, { status: 400 });
    }
    if (!category || !Object.values(FactCategory).includes(category)) {
      return NextResponse.json({ error: "دسته‌بندی نامعتبر است." }, { status: 400 });
    }

    const created = await prisma.yaldaFact.create({
      data: {
        title,
        category,
        content,
        answer: body.answer ? String(body.answer).trim() : null,
      },
    });
    await logAdminAction({
      adminId: admin.adminId,
      action: "FACT_CREATED",
      targetType: "YaldaFact",
      targetId: created.id,
      details: { title: created.title, category: created.category },
      ipAddress: getClientIp(req),
    });
    return NextResponse.json({ ok: true, item: created });
  }

  if (body.kind === "card") {
    const title = String(body.title || "").trim();
    const message = String(body.message || "").trim();
    if (!title || !message) {
      return NextResponse.json({ error: "عنوان و متن کارت تبریک الزامی است." }, { status: 400 });
    }

    const created = await prisma.greetingCard.create({
      data: {
        title,
        subtitle: String(body.subtitle || title).trim(),
        message,
        themeColor: String(body.themeColor || "#641E2B").trim(),
        accentColor: "#D5AD68",
        badgeText: "یلدای ۱۴۰۵ • وُنار",
      },
    });
    await logAdminAction({
      adminId: admin.adminId,
      action: "CARD_CREATED",
      targetType: "GreetingCard",
      targetId: created.id,
      details: { title: created.title },
      ipAddress: getClientIp(req),
    });
    return NextResponse.json({ ok: true, item: created });
  }

  return NextResponse.json({ error: "نوع محتوا نامعتبر است" }, { status: 400 });
}

export async function DELETE(req: Request) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "دسترسی غیرمجاز" }, { status: 401 });
  if (admin.role !== "SUPER_ADMIN") return NextResponse.json({ error: "تغییر محتوا فقط برای مدیر ارشد مجاز است." }, { status: 403 });

  const url = new URL(req.url);
  const kind = url.searchParams.get("kind");
  const id = url.searchParams.get("id");
  if (!id || !kind) return NextResponse.json({ error: "پارامتر ناقص است" }, { status: 400 });

  if (kind === "poem") {
    const existing = await prisma.poem.findUnique({ where: { id }, select: { category: true } });
    if (!existing) return NextResponse.json({ error: "مورد پیدا نشد" }, { status: 404 });
    if (existing.category === PoemCategory.HAFEZ_FORTUNE) {
      return NextResponse.json({ error: "غزل‌های فال حافظ قابل حذف از این بخش نیستند." }, { status: 400 });
    }
    await prisma.poem.delete({ where: { id } });
  } else if (kind === "fact") {
    await prisma.yaldaFact.delete({ where: { id } });
  } else if (kind === "card") {
    await prisma.greetingCard.delete({ where: { id } });
  } else {
    return NextResponse.json({ error: "نوع محتوا نامعتبر است" }, { status: 400 });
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
