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
    const targetId = typeof body?.factId === "string" ? body.factId.trim() : "";
    const action = body?.action === "unlike" ? "unlike" : "like";

    if (!targetId) {
      return NextResponse.json({ error: "شناسه معتبر نیست" }, { status: 400 });
    }

    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.yaldaFact.findUnique({
        where: { id: targetId },
        select: { id: true, likesCount: true },
      });
      if (!existing) return null;

      if (action === "like") {
        const created = await tx.factLike.createMany({
          data: [{ userId: session.userId, factId: targetId }],
          skipDuplicates: true,
        });
        if (created.count > 0) {
          const updated = await tx.yaldaFact.update({
            where: { id: targetId },
            data: { likesCount: { increment: 1 } },
            select: { likesCount: true },
          });
          return { likesCount: updated.likesCount, liked: true };
        }
        return { likesCount: existing.likesCount, liked: true };
      }

      const deleted = await tx.factLike.deleteMany({
        where: { userId: session.userId, factId: targetId },
      });
      if (deleted.count > 0) {
        await tx.yaldaFact.updateMany({
          where: { id: targetId, likesCount: { gt: 0 } },
          data: { likesCount: { decrement: 1 } },
        });
      }
      const latest = await tx.yaldaFact.findUnique({
        where: { id: targetId },
        select: { likesCount: true },
      });
      return { likesCount: latest?.likesCount ?? 0, liked: false };
    });

    if (!result) {
      return NextResponse.json({ error: "مورد یافت نشد" }, { status: 404 });
    }

    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error("POST /api/yaldaFact/like error:", err);
    return NextResponse.json({ error: "خطا در ثبت لایک" }, { status: 500 });
  }
}
