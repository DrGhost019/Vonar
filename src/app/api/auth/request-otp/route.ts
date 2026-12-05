import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { normalizeIranPhone } from "@/lib/persian";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { sendOtpSms } from "@/lib/sms";

const schema = z.object({
  displayName: z.string().trim().min(2, "نام باید حداقل ۲ کاراکتر باشد").max(40),
  phone: z.string().trim().min(10, "شماره موبایل معتبر وارد کنید"),
});

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "اطلاعات ورودی نامعتبر است" },
        { status: 400 }
      );
    }

    const phone = normalizeIranPhone(parsed.data.phone);
    if (!phone) {
      return NextResponse.json(
        { error: "فرمت شماره موبایل صحیح نیست (مثلاً 09123456789)" },
        { status: 400 }
      );
    }

    const ipLimit = checkRateLimit(`otp:ip:${ip}`, 10, 10 * 60 * 1000);
    const phoneLimit = checkRateLimit(`otp:phone:${phone}`, 3, 10 * 60 * 1000);
    if (!ipLimit.allowed || !phoneLimit.allowed) {
      return NextResponse.json(
        { error: "تعداد درخواست‌های کد تأیید زیاد است. لطفاً چند دقیقه دیگر تلاش کنید." },
        { status: 429 }
      );
    }

    const code = String(crypto.randomInt(10000, 99999));
    const codeHash = await bcrypt.hash(code, 10);
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    const existingUser = await prisma.user.findUnique({ where: { phone } });

    await prisma.otpVerification.create({
      data: {
        userId: existingUser?.id,
        phone,
        codeHash,
        expiresAt,
      },
    });

    const smsResult = await sendOtpSms(phone, code);
    if (!smsResult.sent) {
      return NextResponse.json(
        { error: "ارسال پیامک با خطا مواجه شد. لطفاً دوباره تلاش کنید." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      ok: true,
      message: "کد تأیید به شماره شما ارسال شد.",
      devCode: smsResult.devCode,
    });
  } catch (err) {
    console.error("request-otp error:", err);
    return NextResponse.json({ error: "خطای سرور در ارسال کد تأیید" }, { status: 500 });
  }
}
