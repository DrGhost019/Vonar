import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { createUserSession } from "@/lib/auth";

const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, "نام و نام خانوادگی حداقل ۲ کاراکتر باشد").max(60),
    username: z
      .string()
      .trim()
      .min(3, "نام کاربری حداقل ۳ کاراکتر باشد")
      .max(30, "نام کاربری حداکثر ۳۰ کاراکتر باشد")
      .regex(/^[a-zA-Z0-9._-]+$/, "نام کاربری فقط می‌تواند شامل حروف انگلیسی، عدد، نقطه و خط تیره باشد"),
    password: z.string().min(8, "رمز عبور حداقل باید ۸ کاراکتر باشد").max(72),
    confirmPassword: z.string(),
    birthDateShamsi: z
      .string()
      .trim()
      .regex(/^\d{4}\/\d{2}\/\d{2}$/, "تاریخ تولد شمسی را به‌درستی انتخاب کنید"),
    email: z
      .string()
      .trim()
      .email("فرمت ایمیل معتبر نیست")
      .optional()
      .or(z.literal("")),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "رمز عبور و تکرار آن یکسان نیستند",
    path: ["confirmPassword"],
  });

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const regLimit = checkRateLimit(`register:ip:${ip}`, 5, 15 * 60 * 1000);
    if (!regLimit.allowed) {
      return NextResponse.json(
        { error: "تعداد درخواست ثبت‌نام بیش از حد مجاز است. لطفاً کمی بعد تلاش کنید." },
        { status: 429, headers: { "Retry-After": String(regLimit.retryAfterSec) } }
      );
    }
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      const firstErr = parsed.error.issues[0]?.message || "اطلاعات واردشده نامعتبر است";
      return NextResponse.json({ error: firstErr }, { status: 400 });
    }

    const { fullName, password, birthDateShamsi } = parsed.data;
    const WEAK_PASSWORDS = new Set(["12345678", "123456789", "1234567890", "password", "qwerty123", "11111111", "00000000", "vonar123"]);
    if (WEAK_PASSWORDS.has(password.toLowerCase())) {
      return NextResponse.json(
        { error: "لطفاً یک رمز عبور قوی‌تر انتخاب کنید." },
        { status: 400 }
      );
    }
    const username = parsed.data.username.toLowerCase();
    const email = parsed.data.email ? parsed.data.email.toLowerCase() : null;

    // جلوگیری از تداخل نام کاربری با ادمین‌ها
    const adminConflict = await prisma.admin.findUnique({ where: { username } });
    if (adminConflict) {
      return NextResponse.json(
        { error: "این نام کاربری قابل انتخاب نیست." },
        { status: 409 }
      );
    }

    const existingUsername = await prisma.user.findUnique({ where: { username } });
    if (existingUsername) {
      return NextResponse.json(
        { error: "این نام کاربری قبلاً ثبت شده است." },
        { status: 409 }
      );
    }

    if (email) {
      const existingEmail = await prisma.user.findUnique({ where: { email } });
      if (existingEmail) {
        return NextResponse.json(
          { error: "این ایمیل قبلاً در سیستم ثبت شده است." },
          { status: 409 }
        );
      }
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: {
        displayName: fullName,
        username,
        passwordHash,
        birthDateShamsi,
        email,
      },
      select: {
        id: true,
        displayName: true,
        username: true,
        email: true,
        birthDateShamsi: true,
      },
    });

    await createUserSession({
      userId: user.id,
      displayName: user.displayName,
    });

    return NextResponse.json(
      {
        ok: true,
        user: {
          userId: user.id,
          displayName: user.displayName,
          username: user.username,
          email: user.email,
          birthDateShamsi: user.birthDateShamsi,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("register error:", err);
    return NextResponse.json({ error: "خطا در ثبت‌نام کاربر" }, { status: 500 });
  }
}
