import { NextResponse } from "next/server";
import { PoemCategory } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getContestSettingsMap } from "@/lib/settings";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type") || "all";

    if (type === "poems") {
      const poems = await prisma.poem.findMany({
        where: {
          isActive: true,
          category: { not: PoemCategory.HAFEZ_FORTUNE },
        },
        orderBy: [{ likesCount: "desc" }, { createdAt: "desc" }],
      });
      return NextResponse.json({ poems });
    }

    if (type === "facts") {
      const facts = await prisma.yaldaFact.findMany({
        where: { isActive: true },
        orderBy: [{ likesCount: "desc" }, { createdAt: "asc" }],
      });
      return NextResponse.json({ facts });
    }

    if (type === "cards") {
      const cards = await prisma.greetingCard.findMany({
        where: { isActive: true },
        orderBy: { createdAt: "asc" },
      });
      return NextResponse.json({ cards });
    }

    const [settings, approvedPhotos, totalParticipants, activeRooms] = await Promise.all([
      getContestSettingsMap(),
      prisma.photoSubmission.findMany({
        where: { status: "APPROVED" },
        orderBy: { createdAt: "desc" },
        take: 6,
        select: {
          id: true,
          title: true,
          imageUrl: true,
          user: { select: { displayName: true } },
        },
      }),
      prisma.user.count(),
      prisma.gameRoom.count({ where: { status: { in: ["WAITING", "PLAYING"] } } }),
    ]);

    return NextResponse.json({
      settings,
      latestPhotos: approvedPhotos.map((p) => ({
        id: p.id,
        title: p.title,
        imageUrl: p.imageUrl,
        authorName: p.user.displayName,
      })),
      stats: { totalParticipants, activeRooms },
    });
  } catch (err) {
    console.error("GET /api/content error:", err);
    return NextResponse.json({ error: "خطا در دریافت محتوا" }, { status: 500 });
  }
}
