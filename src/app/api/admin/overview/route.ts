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
    yaldatonParticipants,
    yaldatonSubmitted,
    activeRooms,
    allRooms,
    users,
    logs,
    photoWinner,
    yaldatonWinner,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.photoSubmission.count(),
    prisma.photoSubmission.count({ where: { status: "PENDING" } }),
    prisma.photoSubmission.count({ where: { status: "APPROVED" } }),
    prisma.photoContestEntry.count({ where: { isEligible: true } }),
    prisma.hackathonEntry.count(),
    prisma.hackathonEntry.count({ where: { repoUrl: { not: null } } }),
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
              { username: { contains: q, mode: "insensitive" } },
              { email: { contains: q, mode: "insensitive" } },
            ],
          }
        : undefined,
      orderBy: { createdAt: "desc" },
      take: 500,
      include: {
        hackathonEntry: true,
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
        user: { select: { displayName: true, email: true } },
        submission: { select: { title: true, imageUrl: true } },
      },
    }),
    prisma.hackathonEntry.findFirst({
      where: { status: "WINNER" },
      orderBy: { finalScore: "desc" },
      include: { user: { select: { displayName: true, username: true, email: true } } },
    }),
  ]);

  return NextResponse.json({
    stats: {
      totalUsers,
      totalPhotos,
      pendingPhotos,
      approvedPhotos,
      eligibleEntries,
      riddleParticipants: yaldatonParticipants,
      yaldatonParticipants,
      yaldatonSubmitted,
      activeRooms,
    },
    rooms: allRooms,
    users,
    logs,
    winners: { photoWinner, riddleWinner: yaldatonWinner, yaldatonWinner },
  });
}
