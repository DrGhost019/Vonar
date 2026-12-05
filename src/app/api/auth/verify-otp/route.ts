import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { normalizeIranPhone, normalizePersian } from "@/lib/persian";
import { createUserSession } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const schema = z.object({
  displayName: z.string().trim().min(2).max(40),
  phone: z.string().trim().min(10),
  code: z.string().trim().min(4).max(8),
});

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`verify-otp:${ip}`, 15, 10 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json({ error: "تعداد تلاش بیش از حد مجاز است." }, { status: 429 });
    }

    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "اطلاعات ورودی کامل نیست." }, { status: 400 });
    }

    const phone = normalizeIranPhone(parsed.data.phone);
    if (!phone) {
      return NextResponse.json({ error: "شماره موبایل معتبر نیست." }, { status: 400 });
    }

    const cleanCode = normalizePersian(parsed.data.code).replace(/\D/g, "");

    const otpRecord = await prisma.otpVerification.findFirst({
      where: {
        phone,
        used: false,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: "desc" },
    });

    if (!otpRecord) {
      return NextResponse.json(
        { error: "کد تأیید منقضی شده یا وجود ندارد. لطفاً کد جدید دریافت کنید." },
        { status: 400 }
      );
    }

    if (otpRecord.attempts >= 5) {
      return NextResponse.json(
        { error: "تعداد دفعات اشتباه به حد مجاز رسید. لطفاً کد جدید بگیرید." },
        { status: 429 }
      );
    }

    const matches = await bcrypt.compare(cleanCode, otpRecord.codeHash);
    if (!matches) {
      await prisma.otpVerification.update({
        where: { id: otpRecord.id },
        data: { attempts: { increment: 1 } },
      });
      return NextResponse.json({ error: "کد تأیید اشتباه است." }, { status: 400 });
    }

    const user = await prisma.user.upsert({
      where: { phone },
      update: {
        displayName: parsed.data.displayName,
        phoneVerified: true,
      },
      create: {
        displayName: parsed.data.displayName,
        phone,
        phoneVerified: true,
      },
    });

    await prisma.otpVerification.update({
      where: { id: otpRecord.id },
      data: { used: true, userId: user.id },
    });

    await createUserSession({
      userId: user.id,
      displayName: user.displayName,
    });

    return NextResponse.json({
      ok: true,
      user: { userId: user.id, displayName: user.displayName },
    });
  } catch (err) {
    console.error("verify-otp error:", err);
    return NextResponse.json({ error: "خطای سرور در تأیید کد" }, { status: 500 });
  }
}
