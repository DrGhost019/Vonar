import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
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
    const poemId = typeof body?.poemId === "string" ? body.poemId.trim() : "";
    const action = body?.action === "unlike" ? "unlike" : "like";

    if (!poemId) {
      return NextResponse.json({ error: "شناسه شعر معتبر نیست" }, { status: 400 });
    }

    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.poem.findUnique({
        where: { id: poemId },
        select: { id: true, likesCount: true },
      });
      if (!existing) return null;

      if (action === "like") {
        try {
          await tx.poemLike.create({
            data: { userId: session.userId, poemId },
          });
        } catch (e) {
          if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
            return { likesCount: existing.likesCount, liked: true };
          }
          throw e;
        }
        const updated = await tx.poem.update({
          where: { id: poemId },
          data: { likesCount: { increment: 1 } },
          select: { likesCount: true },
        });
        return { likesCount: updated.likesCount, liked: true };
      }

      const deleted = await tx.poemLike.deleteMany({
        where: { userId: session.userId, poemId },
      });
      if (deleted.count === 0) {
        return { likesCount: existing.likesCount, liked: false };
      }
      const nextCount = Math.max(0, existing.likesCount - 1);
      const updated = await tx.poem.update({
        where: { id: poemId },
        data: { likesCount: nextCount },
        select: { likesCount: true },
      });
      return { likesCount: updated.likesCount, liked: false };
    });

    if (!result) {
      return NextResponse.json({ error: "شعر مورد نظر یافت نشد" }, { status: 404 });
    }

    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error("POST /api/poems/like error:", err);
    return NextResponse.json({ error: "خطا در ثبت لایک" }, { status: 500 });
  }
}
