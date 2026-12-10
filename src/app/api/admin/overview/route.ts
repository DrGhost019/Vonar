import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "دسترسی غیرمجاز" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim();
  const page = Math.max(1, Number(searchParams.get("page") || 1) || 1);
  const limit = Math.min(200, Math.max(10, Number(searchParams.get("limit") || 100) || 100));
  const skip = (page - 1) * limit;

  const userWhere = q
    ? {
        OR: [
          { displayName: { contains: q, mode: "insensitive" as const } },
          { username: { contains: q, mode: "insensitive" as const } },
          { email: { contains: q, mode: "insensitive" as const } },
        ],
      }
    : undefined;

  const [
    totalUsers,
    usersTotal,
    totalPhotos,
    pendingPhotos,
    approvedPhotos,
    eligibleEntries,
    yaldatonParticipants,
    yaldatonSubmitted,
    activeRooms,
    users,
    logs,
    photoWinner,
    yaldatonWinner,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: userWhere }),
    prisma.photoSubmission.count(),
    prisma.photoSubmission.count({ where: { status: "PENDING" } }),
    prisma.photoSubmission.count({ where: { status: "APPROVED" } }),
    prisma.photoContestEntry.count({ where: { isEligible: true } }),
    prisma.hackathonEntry.count(),
    prisma.hackathonEntry.count({ where: { repoUrl: { not: null } } }),
    prisma.gameRoom.count({ where: { status: { in: ["WAITING", "PLAYING"] } } }),
    prisma.user.findMany({
      where: userWhere,
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
      select: {
        id: true,
        displayName: true,
        username: true,
        email: true,
        createdAt: true,
        hackathonEntry: {
          select: {
            id: true,
            topicNumber: true,
            status: true,
            finalScore: true,
            submittedAt: true,
          },
        },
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
        user: { select: { displayName: true, username: true, email: true } },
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
    usersPagination: { page, limit, total: usersTotal, totalPages: Math.max(1, Math.ceil(usersTotal / limit)) },
    users,
    logs,
    winners: { photoWinner, riddleWinner: yaldatonWinner, yaldatonWinner },
  });
}
