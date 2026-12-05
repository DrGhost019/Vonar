import { NextResponse } from "next/server";
import { PoemCategory } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const excludeId = searchParams.get("excludeId");

    const whereClause = {
      category: PoemCategory.HAFEZ_FORTUNE,
      isActive: true,
      ...(excludeId ? { id: { not: excludeId } } : {}),
    };

    const total = await prisma.poem.count({ where: whereClause });

    if (total === 0) {
      return NextResponse.json(
        { error: "هیچ فالی در بانک اشعار ثبت نشده است." },
        { status: 404 }
      );
    }

    const randomSkip = Math.floor(Math.random() * total);
    const fortune = await prisma.poem.findFirst({
      where: whereClause,
      skip: randomSkip,
      select: {
        id: true,
        ghazalNumber: true,
        title: true,
        poet: true,
        content: true,
        interpretation: true,
      },
    });

    if (!fortune) {
      return NextResponse.json(
        { error: "خطا در انتخاب تصادفی فال حافظ." },
        { status: 404 }
      );
    }

    return NextResponse.json({ fortune, total });
  } catch (err) {
    console.error("hafez API error:", err);
    return NextResponse.json({ error: "خطا در دریافت فال حافظ" }, { status: 500 });
  }
}
