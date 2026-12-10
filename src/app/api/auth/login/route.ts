import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  createAdminSession,
  createUserSession,
  clearAdminSession,
  clearUserSession,
} from "@/lib/auth";

const loginSchema = z.object({
  username: z.string().trim().min(2, "نام کاربری را وارد کنید"),
  password: z.string().min(1, "رمز عبور را وارد کنید"),
});

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const ipLimit = checkRateLimit(`login:ip:${ip}`, 15, 15 * 60 * 1000);
    if (!ipLimit.allowed) {
      return NextResponse.json(
        { error: "تلاش‌های ورود بیش از حد مجاز بوده است. لطفاً کمی بعد دوباره امتحان کنید." },
        { status: 429, headers: { "Retry-After": String(ipLimit.retryAfterSec) } }
      );
    }
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "اطلاعات ورود ناقص است" },
        { status: 400 }
      );
    }

    const identifier = parsed.data.username.trim();
    const identifierLower = identifier.toLowerCase();
    const userLimit = checkRateLimit(`login:id:${ip}:${identifierLower}`, 8, 15 * 60 * 1000);
    const acctLimit = checkRateLimit(`login:acct:${identifierLower}`, 15, 15 * 60 * 1000);
    if (!acctLimit.allowed) {
      return NextResponse.json(
        { error: "تعداد تلاش ناموفق برای این حساب بیش از حد مجاز بوده است. لطفاً ۱۵ دقیقه بعد تلاش کنید." },
        { status: 429, headers: { "Retry-After": String(acctLimit.retryAfterSec) } }
      );
    }
    if (!userLimit.allowed) {
      return NextResponse.json(
        { error: "تعداد تلاش ناموفق برای این حساب زیاد بوده است. لطفاً ۱۵ دقیقه بعد تلاش کنید." },
        { status: 429, headers: { "Retry-After": String(userLimit.retryAfterSec) } }
      );
    }
    const { password } = parsed.data;

    // ۱. بررسی ورود مدیر ارشد از همان صفحه ورود
    const admin = await prisma.admin.findFirst({
      where: {
        OR: [{ username: identifier }, { username: identifierLower }],
        isActive: true,
      },
    });

    if (admin) {
      const validAdminPass = await bcrypt.compare(password, admin.passwordHash);
      if (validAdminPass) {
        clearUserSession();
        await createAdminSession({
          adminId: admin.id,
          username: admin.username,
          fullName: admin.fullName,
          role: admin.role,
        });
        return NextResponse.json({
          ok: true,
          isAdmin: true,
          redirectTo: "/admin",
          admin: {
            username: admin.username,
            fullName: admin.fullName,
            role: admin.role,
          },
        });
      }
      return NextResponse.json(
        { error: "نام کاربری یا رمز عبور اشتباه است." },
        { status: 401 }
      );
    }

    // ۲. بررسی ورود کاربر عادی (با نام کاربری یا ایمیل)
    const user = await prisma.user.findFirst({
      where: {
        OR: [{ username: identifierLower }, { email: identifierLower }],
      },
    });

    if (!user || !user.passwordHash) {
      return NextResponse.json(
        { error: "نام کاربری یا رمز عبور اشتباه است." },
        { status: 401 }
      );
    }

    const validPass = await bcrypt.compare(password, user.passwordHash);
    if (!validPass) {
      return NextResponse.json(
        { error: "نام کاربری یا رمز عبور اشتباه است." },
        { status: 401 }
      );
    }

    clearAdminSession();
    await createUserSession({
      userId: user.id,
      displayName: user.displayName,
    });

    return NextResponse.json({
      ok: true,
      isAdmin: false,
      redirectTo: "/",
      user: {
        userId: user.id,
        displayName: user.displayName,
        username: user.username,
        email: user.email,
      },
    });
  } catch (err) {
    console.error("login error:", err);
    return NextResponse.json({ error: "خطا در ورود به حساب کاربری" }, { status: 500 });
  }
}
