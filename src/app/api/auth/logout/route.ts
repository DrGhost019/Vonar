import { NextResponse } from "next/server";
import { clearAdminSession, clearUserSession } from "@/lib/auth";

export async function POST() {
  clearUserSession();
  clearAdminSession();
  return NextResponse.json({ ok: true });
}
