import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createAdminSession } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { logAdminAction } from "@/lib/audit";

const schema = z.object({
  username: z.string().trim().min(2),
  password: z.string().min(4),
});

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`admin-login:${ip}`, 10, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "تعداد تلاش‌های ورود بیش از حد مجاز است. لطفاً کمی بعد تلاش کنید." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "نام کاربری و رمز عبور را وارد کنید." }, { status: 400 });
    }

    const admin = await prisma.admin.findUnique({
      where: { username: parsed.data.username },
    });

    if (!admin || !admin.isActive) {
      return NextResponse.json({ error: "نام کاربری یا رمز عبور نادرست است." }, { status: 401 });
    }

    const valid = await bcrypt.compare(parsed.data.password, admin.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: "نام کاربری یا رمز عبور نادرست است." }, { status: 401 });
    }

    await createAdminSession({
      adminId: admin.id,
      username: admin.username,
      fullName: admin.fullName,
      role: admin.role,
    });

    await logAdminAction({
      adminId: admin.id,
      action: "ADMIN_LOGIN",
      targetType: "Admin",
      targetId: admin.id,
      ipAddress: ip,
    });

    return NextResponse.json({
      ok: true,
      admin: {
        adminId: admin.id,
        username: admin.username,
        fullName: admin.fullName,
        role: admin.role,
      },
    });
  } catch (err) {
    console.error("admin login error:", err);
    return NextResponse.json({ error: "خطای سرور در ورود مدیر" }, { status: 500 });
  }
}
