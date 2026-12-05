import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logAdminAction } from "@/lib/audit";
import { getClientIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "دسترسی غیرمجاز" }, { status: 401 });

  const settings = await prisma.contestSetting.findMany({ orderBy: { key: "asc" } });
  return NextResponse.json({ settings });
}

export async function PATCH(req: Request) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "دسترسی غیرمجاز" }, { status: 401 });
  if (admin.role !== "SUPER_ADMIN") {
    return NextResponse.json(
      { error: "تغییر تنظیمات کلی فقط برای Super Admin مجاز است." },
      { status: 403 }
    );
  }

  const body = await req.json();
  const updates: Array<{ key: string; value: string }> = Array.isArray(body?.updates)
    ? body.updates
    : [];

  for (const u of updates) {
    await prisma.contestSetting.update({
      where: { key: u.key },
      data: { value: String(u.value) },
    });
  }

  await logAdminAction({
    adminId: admin.adminId,
    action: "SETTINGS_UPDATED",
    targetType: "ContestSetting",
    details: { keys: updates.map((u) => u.key) },
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ ok: true });
}
