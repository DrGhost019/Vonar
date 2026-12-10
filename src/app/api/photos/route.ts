import { NextResponse } from "next/server";
import { PhotoStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getUserSession } from "@/lib/auth";
import { saveUploadedPhoto, deleteUploadedPhoto } from "@/lib/storage";
import { getContestSettingsMap } from "@/lib/settings";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getUserSession();
    const settings = await getContestSettingsMap();

    // Public gallery: ONLY approved photos, NEVER returning user phone numbers
    const gallery = await prisma.photoSubmission.findMany({
      where: { status: PhotoStatus.APPROVED },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        title: true,
        caption: true,
        imageUrl: true,
        createdAt: true,
        user: { select: { displayName: true } },
      },
    });

    let mySubmissions: Array<{
      id: string;
      title: string | null;
      caption: string | null;
      imageUrl: string;
      status: PhotoStatus;
      rejectionReason: string | null;
      createdAt: Date;
    }> = [];

    if (session) {
      mySubmissions = await prisma.photoSubmission.findMany({
        where: { userId: session.userId },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          title: true,
          caption: true,
          imageUrl: true,
          status: true,
          rejectionReason: true,
          createdAt: true,
        },
      });
    }

    const winner =
      settings.winners_announced === "true"
        ? await prisma.photoContestEntry.findFirst({
            where: { isWinner: true },
            select: {
              drawnAt: true,
              user: { select: { displayName: true } },
              submission: { select: { title: true, imageUrl: true } },
            },
          })
        : null;

    return NextResponse.json({
      gallery: gallery.map((g) => ({
        id: g.id,
        title: g.title,
        caption: g.caption,
        imageUrl: g.imageUrl,
        createdAt: g.createdAt,
        authorName: g.user.displayName,
      })),
      mySubmissions,
      contest: {
        isActive: settings.photo_contest_active !== "false",
        endAt: settings.photo_contest_end_at || null,
        maxPerUser: Number(settings.photo_max_per_user || "1"),
        rules: settings.photo_contest_rules || "",
        winner,
      },
    });
  } catch (err) {
    console.error("GET /api/photos error:", err);
    return NextResponse.json({ error: "خطا در بارگذاری گالری عکس‌ها" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`photo-upload:${ip}`, 8, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "تعداد تلاش‌های ارسال تصویر بیش از حد مجاز است." },
        { status: 429 }
      );
    }

    const session = await getUserSession();
    if (!session) {
      return NextResponse.json(
        { error: "برای شرکت در مسابقه عکس ابتدا وارد حساب کاربری خود شوید." },
        { status: 401 }
      );
    }

    const settings = await getContestSettingsMap();
    if (settings.photo_contest_active === "false") {
      return NextResponse.json(
        { error: "مهلت ارسال عکس در مسابقه به پایان رسیده است." },
        { status: 403 }
      );
    }

    const maxPerUser = Number(settings.photo_max_per_user || "1");
    const existingCount = await prisma.photoSubmission.count({
      where: {
        userId: session.userId,
        status: { in: [PhotoStatus.PENDING, PhotoStatus.APPROVED] },
      },
    });

    if (existingCount >= maxPerUser) {
      return NextResponse.json(
        {
          error: `هر حساب کاربری حداکثر مجاز به ارسال ${maxPerUser} عکس است. عکس شما قبلاً ثبت شده است.`,
        },
        { status: 409 }
      );
    }

    const formData = await req.formData();
    const file = formData.get("photo");
    const title = String(formData.get("title") || "").trim().slice(0, 80);
    const caption = String(formData.get("caption") || "").trim().slice(0, 300);
    const consent = formData.get("consent") === "true";

    if (!consent) {
      return NextResponse.json(
        { error: "برای شرکت در مسابقه، موافقت با شرایط انتشار عمومی عکس الزامی است." },
        { status: 400 }
      );
    }

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "لطفاً یک فایل تصویر انتخاب کنید." }, { status: 400 });
    }

    const saved = await saveUploadedPhoto(file);

    let submission;
    try {
      submission = await prisma.$transaction(async (tx) => {
        const latestCount = await tx.photoSubmission.count({
          where: {
            userId: session.userId,
            status: { in: [PhotoStatus.PENDING, PhotoStatus.APPROVED] },
          },
        });
        if (latestCount >= maxPerUser) {
          throw new Error("PHOTO_LIMIT_EXCEEDED");
        }
      const sub = await tx.photoSubmission.create({
        data: {
          userId: session.userId,
          title: title || null,
          caption: caption || null,
          imageUrl: saved.imageUrl,
          mimeType: saved.mimeType,
          fileSize: saved.fileSize,
          consentGiven: true,
          status: PhotoStatus.PENDING,
        },
      });

      await tx.photoContestEntry.upsert({
        where: { userId: session.userId },
        update: { submissionId: sub.id, isEligible: false },
        create: {
          userId: session.userId,
          submissionId: sub.id,
          isEligible: false,
        },
      });

      return sub;
      }, { isolationLevel: "Serializable" });
    } catch (txErr) {
      await deleteUploadedPhoto(saved.imageUrl);
      if (txErr instanceof Error && txErr.message === "PHOTO_LIMIT_EXCEEDED") {
        return NextResponse.json(
          { error: `هر حساب کاربری حداکثر مجاز به ارسال ${maxPerUser} عکس است.` },
          { status: 409 }
        );
      }
      throw txErr;
    }

    return NextResponse.json({
      ok: true,
      submission: {
        id: submission.id,
        title: submission.title,
        caption: submission.caption,
        imageUrl: submission.imageUrl,
        status: submission.status,
      },
      message: "عکست با موفقیت ثبت شد و پس از بررسی مدیر در گالری عمومی نمایش داده می‌شه.",
    });
  } catch (err: unknown) {
    console.error("POST /api/photos error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "خطا در آپلود تصویر" },
      { status: 400 }
    );
  }
}
