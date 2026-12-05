import { NextResponse } from "next/server";
import { clearUserSession, getUserSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { maskPhone } from "@/lib/persian";

export async function GET() {
  const session = await getUserSession();
  if (!session) {
    return NextResponse.json({ user: null });
  }
  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, displayName: true, phone: true, phoneVerified: true },
  });
  if (!user) {
    return NextResponse.json({ user: null });
  }
  return NextResponse.json({
    user: {
      userId: user.id,
      displayName: user.displayName,
      maskedPhone: maskPhone(user.phone),
      phoneVerified: user.phoneVerified,
    },
  });
}

export async function DELETE() {
  clearUserSession();
  return NextResponse.json({ ok: true });
}
