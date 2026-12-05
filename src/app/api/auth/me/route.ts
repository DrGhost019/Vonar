import { NextResponse } from "next/server";
import {
  clearAdminSession,
  clearUserSession,
  getAdminSession,
  getUserSession,
} from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { maskPhone } from "@/lib/persian";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [userSession, adminSession] = await Promise.all([
      getUserSession(),
      getAdminSession(),
    ]);

    let userData = null;
    if (userSession) {
      const user = await prisma.user.findUnique({
        where: { id: userSession.userId },
        select: {
          id: true,
          displayName: true,
          username: true,
          email: true,
          birthDateShamsi: true,
          avatarUrl: true,
          phone: true,
          phoneVerified: true,
        },
      });
      if (user) {
        userData = {
          userId: user.id,
          displayName: user.displayName,
          username: user.username,
          email: user.email,
          birthDateShamsi: user.birthDateShamsi,
          avatarUrl: user.avatarUrl,
          maskedPhone: user.phone ? maskPhone(user.phone) : null,
          phoneVerified: user.phoneVerified,
        };
      }
    }

    return NextResponse.json({
      user: userData,
      admin: adminSession
        ? {
            adminId: adminSession.adminId,
            username: adminSession.username,
            fullName: adminSession.fullName,
            role: adminSession.role,
          }
        : null,
    });
  } catch (err) {
    console.error("/api/auth/me error:", err);
    return NextResponse.json({ user: null, admin: null });
  }
}

export async function DELETE() {
  clearUserSession();
  clearAdminSession();
  return NextResponse.json({ ok: true });
}