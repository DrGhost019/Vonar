import { NextResponse } from "next/server";
import { createSocketToken, getUserSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getUserSession();
  if (!session) {
    return NextResponse.json(
      { error: "برای ورود به بازی باید وارد حساب کاربری خود شوید." },
      { status: 401 }
    );
  }
  const token = await createSocketToken(session);
  return NextResponse.json({ token, user: session });
}
