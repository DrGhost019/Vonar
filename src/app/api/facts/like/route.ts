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
    const factId = typeof body?.factId === "string" ? body.factId.trim() : "";
    const action = body?.action === "unlike" ? "unlike" : "like";

    if (!factId) {
      return NextResponse.json({ error: "شناسه دانستنی معتبر نیست" }, { status: 400 });
    }

    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.yaldaFact.findUnique({
        where: { id: factId },
        select: { id: true, likesCount: true },
      });
      if (!existing) return null;

      if (action === "like") {
        try {
          await tx.factLike.create({
            data: { userId: session.userId, factId },
          });
        } catch (e) {
          if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
            return { likesCount: existing.likesCount, liked: true };
          }
          throw e;
        }
        const updated = await tx.yaldaFact.update({
          where: { id: factId },
          data: { likesCount: { increment: 1 } },
          select: { likesCount: true },
        });
        return { likesCount: updated.likesCount, liked: true };
      }

      const deleted = await tx.factLike.deleteMany({
        where: { userId: session.userId, factId },
      });
      if (deleted.count === 0) {
        return { likesCount: existing.likesCount, liked: false };
      }
      const nextCount = Math.max(0, existing.likesCount - 1);
      const updated = await tx.yaldaFact.update({
        where: { id: factId },
        data: { likesCount: nextCount },
        select: { likesCount: true },
      });
      return { likesCount: updated.likesCount, liked: false };
    });

    if (!result) {
      return NextResponse.json({ error: "مورد یافت نشد" }, { status: 404 });
    }

    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error("POST /api/facts/like error:", err);
    return NextResponse.json({ error: "خطا در ثبت لایک" }, { status: 500 });
  }
}
