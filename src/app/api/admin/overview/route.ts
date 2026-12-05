import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "دسترسی غیرمجاز" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim();

  const [
    totalUsers,
    totalPhotos,
    pendingPhotos,
    approvedPhotos,
    eligibleEntries,
    totalRiddles,
    riddleParticipants,
    activeRooms,
    allRooms,
    users,
    logs,
    photoWinner,
    riddleWinner,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.photoSubmission.count(),
    prisma.photoSubmission.count({ where: { status: "PENDING" } }),
    prisma.photoSubmission.count({ where: { status: "APPROVED" } }),
    prisma.photoContestEntry.count({ where: { isEligible: true } }),
    prisma.riddle.count({ where: { isActive: true } }),
    prisma.riddleScore.count(),
    prisma.gameRoom.count({ where: { status: { in: ["WAITING", "PLAYING"] } } }),
    prisma.gameRoom.findMany({
      orderBy: { updatedAt: "desc" },
      take: 30,
      include: { _count: { select: { players: true, rounds: true } } },
    }),
    prisma.user.findMany({
      where: q
        ? {
            OR: [
              { displayName: { contains: q, mode: "insensitive" } },
              { phone: { contains: q } },
            ],
          }
        : undefined,
      orderBy: { createdAt: "desc" },
      take: 50,
      include: {
        riddleScore: true,
        _count: { select: { photoSubmissions: true } },
      },
    }),
    prisma.adminActivityLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 40,
      include: { admin: { select: { fullName: true, username: true, role: true } } },
    }),
    prisma.photoContestEntry.findFirst({
      where: { isWinner: true },
      include: {
        user: { select: { displayName: true, phone: true } },
        submission: { select: { title: true, imageUrl: true } },
      },
    }),
    prisma.riddleScore.findFirst({
      where: { isWinner: true },
      include: { user: { select: { displayName: true, phone: true } } },
    }),
  ]);

  return NextResponse.json({
    stats: {
      totalUsers,
      totalPhotos,
      pendingPhotos,
      approvedPhotos,
      eligibleEntries,
      totalRiddles,
      riddleParticipants,
      activeRooms,
    },
    rooms: allRooms,
    users,
    logs,
    winners: { photoWinner, riddleWinner },
  });
}
