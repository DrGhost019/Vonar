import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserSession } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const session = await getUserSession();
    if (!session) {
      return NextResponse.json(
        { error: "برای لایک کردن ابتدا وارد حساب کاربری خود شوید یا ثبت‌نام کنید." },
        { status: 401 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const factId = typeof body?.factId === "string" ? body.factId.trim() : "";
    const action = body?.action === "unlike" ? "unlike" : "like";

    if (!factId) {
      return NextResponse.json({ error: "شناسه دانستنی معتبر نیست" }, { status: 400 });
    }

    const existing = await prisma.yaldaFact.findUnique({
      where: { id: factId },
      select: { id: true, likesCount: true },
    });

    if (!existing) {
      return NextResponse.json({ error: "مورد یافت نشد" }, { status: 404 });
    }

    if (action === "unlike" && existing.likesCount <= 0) {
      return NextResponse.json({ ok: true, likesCount: 0 });
    }

    const updated = await prisma.yaldaFact.update({
      where: { id: factId },
      data: {
        likesCount: action === "like" ? { increment: 1 } : { decrement: 1 },
      },
      select: { id: true, likesCount: true },
    });

    return NextResponse.json({ ok: true, likesCount: Math.max(0, updated.likesCount) });
  } catch (err) {
    console.error("POST /api/facts/like error:", err);
    return NextResponse.json({ error: "خطا در ثبت لایک" }, { status: 500 });
  }
}
