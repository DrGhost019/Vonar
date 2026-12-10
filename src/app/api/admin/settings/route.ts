import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getClientIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const isoDateStr = z
  .string()
  .trim()
  .refine((v) => !Number.isNaN(Date.parse(v)) && /^\d{4}-\d{2}-\d{2}T/.test(v), "فرمت تاریخ ISO نامعتبر است.");

const boolStr = z.enum(["true", "false"]);

const SETTING_VALIDATORS: Record<string, z.ZodType<string>> = {
  photo_contest_active: boolStr,
  yaldaton_contest_active: boolStr,
  winners_announced: boolStr,
  photo_contest_end_at: isoDateStr,
  yaldaton_start_at: isoDateStr,
  yaldaton_end_at: isoDateStr,
  announcement_date: isoDateStr,
  photo_max_per_user: z.string().trim().refine((v) => {
    const n = Number(v);
    return Number.isInteger(n) && n >= 1 && n <= 10;
  }, "حداکثر تعداد عکس باید عدد صحیح بین ۱ تا ۱۰ باشد."),
  photo_contest_rules: z.string().trim().min(10, "متن قوانین باید حداقل ۱۰ کاراکتر باشد.").max(2000),
  yaldaton_contest_rules: z.string().trim().min(10, "متن قوانین باید حداقل ۱۰ کاراکتر باشد.").max(2000),
};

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
  const updates: Array<{ key: string; value: string }> = Array.isArray(body?.updates) ? body.updates : [];

  const sanitized: Array<{ key: string; value: string }> = [];
  const map: Record<string, string> = {};

  for (const u of updates) {
    const key = typeof u?.key === "string" ? u.key : "";
    const validator = SETTING_VALIDATORS[key];
    if (!validator) {
      return NextResponse.json({ error: `کلید تنظیمات نامعتبر است: ${key}` }, { status: 400 });
    }
    const parsed = validator.safeParse(String(u.value ?? ""));
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || `مقدار ${key} نامعتبر است.` },
        { status: 400 }
      );
    }
    sanitized.push({ key, value: parsed.data });
    map[key] = parsed.data;
  }

  if (map.yaldaton_start_at || map.yaldaton_end_at) {
    const existingDates = await prisma.contestSetting.findMany({
      where: { key: { in: ["yaldaton_start_at", "yaldaton_end_at"] } },
    });
    const currentMap: Record<string, string> = {};
    for (const row of existingDates) currentMap[row.key] = row.value;

    const effectiveStart = map.yaldaton_start_at ?? currentMap.yaldaton_start_at;
    const effectiveEnd = map.yaldaton_end_at ?? currentMap.yaldaton_end_at;
    if (effectiveStart && effectiveEnd && Date.parse(effectiveStart) >= Date.parse(effectiveEnd)) {
      return NextResponse.json(
        { error: "زمان شروع یلداتون باید قبل از زمان پایان باشد." },
        { status: 400 }
      );
    }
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
