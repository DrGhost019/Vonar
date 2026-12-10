import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getClientIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const ALLOWED_KEYS = new Set([
  "photo_contest_active",
  "photo_contest_end_at",
  "photo_max_per_user",
  "photo_contest_rules",
  "yaldaton_contest_active",
  "yaldaton_start_at",
  "yaldaton_end_at",
  "yaldaton_contest_rules",
  "winners_announced",
  "announcement_date",
]);

const BOOL_KEYS = new Set(["photo_contest_active", "yaldaton_contest_active", "winners_announced"]);
const DATE_KEYS = new Set(["photo_contest_end_at", "yaldaton_start_at", "yaldaton_end_at", "announcement_date"]);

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

  const sanitized: Array<{ key: string; value: string }> = [];
  for (const u of updates) {
    if (!u || typeof u.key !== "string" || !ALLOWED_KEYS.has(u.key)) {
      return NextResponse.json({ error: `کلید تنظیمات نامعتبر است: ${String(u?.key || "")}` }, { status: 400 });
    }
    const val = String(u.value ?? "").trim();
    if (BOOL_KEYS.has(u.key) && val !== "true" && val !== "false") {
      return NextResponse.json({ error: `مقدار ${u.key} باید true یا false باشد.` }, { status: 400 });
    }
    if (DATE_KEYS.has(u.key) && Number.isNaN(Date.parse(val))) {
      return NextResponse.json({ error: `فرمت تاریخ ${u.key} نامعتبر است.` }, { status: 400 });
    }
    if (u.key === "photo_max_per_user") {
      const n = Number(val);
      if (!Number.isInteger(n) || n < 1 || n > 10) {
        return NextResponse.json({ error: "حداکثر تعداد عکس باید عدد صحیح بین ۱ تا ۱۰ باشد." }, { status: 400 });
      }
    }
    sanitized.push({ key: u.key, value: val.slice(0, 2000) });
  }

  await prisma.$transaction([
    ...sanitized.map((u) =>
      prisma.contestSetting.update({
        where: { key: u.key },
        data: { value: u.value },
      })
    ),
    prisma.adminActivityLog.create({
      data: {
        adminId: admin.adminId,
        action: "SETTINGS_UPDATED",
        targetType: "ContestSetting",
        details: { keys: sanitized.map((u) => u.key) },
        ipAddress: getClientIp(req),
      },
    }),
  ]);

  return NextResponse.json({ ok: true });
}
