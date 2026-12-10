import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  checkRateLimit,
  getClientIp,
  isRateLimited,
  recordFailure,
  resetRateLimit,
} from "@/lib/rate-limit";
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
    const WINDOW_MS = 15 * 60 * 1000;
    const ip = getClientIp(req);
    const ipLimit = checkRateLimit(`login:ip:${ip}`, 100, WINDOW_MS);
    if (!ipLimit.allowed) {
      return NextResponse.json(
        { error: "تلاش‌های ورود از این نشانی بیش از حد مجاز بوده است. لطفاً کمی بعد دوباره امتحان کنید." },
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
    const ipAcctKey = `login:fail:ip_acct:${ip}:${identifierLower}`;
    const acctKey = `login:fail:acct:${identifierLower}`;

    const ipAcctCheck = isRateLimited(ipAcctKey, 6);
    if (!ipAcctCheck.allowed) {
      return NextResponse.json(
        { error: "تعداد تلاش ناموفق برای این حساب از دستگاه شما زیاد بوده است. لطفاً ۱۵ دقیقه بعد تلاش کنید." },
        { status: 429, headers: { "Retry-After": String(ipAcctCheck.retryAfterSec) } }
      );
    }

    const { password } = parsed.data;

    // ۱. بررسی ورود مدیر ارشد از همان صفحه ورود (سیاست سخت‌گیرانه‌تر)
    const admin = await prisma.admin.findFirst({
      where: {
        OR: [{ username: identifier }, { username: identifierLower }],
        isActive: true,
      },
    });

    if (admin) {
      const adminAcctCheck = isRateLimited(acctKey, 5);
      if (!adminAcctCheck.allowed) {
        return NextResponse.json(
          { error: "به دلیل تلاش‌های ناموفق متوالی، ورود به این حساب موقتاً محدود شده است." },
          { status: 429, headers: { "Retry-After": String(adminAcctCheck.retryAfterSec) } }
        );
      }

      const validAdminPass = await bcrypt.compare(password, admin.passwordHash);
      if (validAdminPass) {
        resetRateLimit(ipAcctKey);
        resetRateLimit(acctKey);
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

      recordFailure(ipAcctKey, WINDOW_MS);
      recordFailure(acctKey, WINDOW_MS);
      return NextResponse.json(
        { error: "نام کاربری یا رمز عبور اشتباه است." },
        { status: 401 }
      );
    }

    // ۲. بررسی ورود کاربر عادی (تأخیر افزایشی به‌جای قفل مطلق حساب در سطح کل سیستم)
    const acctStatus = isRateLimited(acctKey, 5);
    if (acctStatus.count >= 5) {
      const delayMs = Math.min(3000, (acctStatus.count - 4) * 400);
      await new Promise((r) => setTimeout(r, delayMs));
    }

    const user = await prisma.user.findFirst({
      where: {
        OR: [{ username: identifierLower }, { email: identifierLower }],
      },
    });

    if (!user || !user.passwordHash) {
      recordFailure(ipAcctKey, WINDOW_MS);
      recordFailure(acctKey, WINDOW_MS);
      return NextResponse.json(
        { error: "نام کاربری یا رمز عبور اشتباه است." },
        { status: 401 }
      );
    }

    const validPass = await bcrypt.compare(password, user.passwordHash);
    if (!validPass) {
      recordFailure(ipAcctKey, WINDOW_MS);
      recordFailure(acctKey, WINDOW_MS);
      return NextResponse.json(
        { error: "نام کاربری یا رمز عبور اشتباه است." },
        { status: 401 }
      );
    }

    resetRateLimit(ipAcctKey);
    resetRateLimit(acctKey);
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
