import { NextResponse } from "next/server";
import { HackathonStatus } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getUserSession } from "@/lib/auth";
import { getTopicByNumber } from "@/lib/yaldaton-data";
import { getContestSettingsMap } from "@/lib/settings";

export const dynamic = "force-dynamic";

const registerSchema = z.object({
  action: z.literal("register"),
  topicNumber: z.number().int().min(1).max(8),
  freeTopicProposal: z.string().trim().max(1000).optional(),
});

const submitRepoSchema = z.object({
  action: z.literal("submit_repo"),
  repoUrl: z
    .string()
    .trim()
    .regex(
      /^https:\/\/(www\.)?github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/?$/,
      "لطفاً یک لینک معتبر و عمومی از ریپوی گیت‌هاب وارد کنید (مثلاً https://github.com/username/repo)."
    ),
});

export async function GET() {
  try {
    const session = await getUserSession();
    const settings = await getContestSettingsMap();
    const openAt = settings.yaldaton_start_at || "2026-12-16T00:00:00+03:30";
    const closeAt = settings.yaldaton_end_at || "2026-12-23T23:59:59+03:30";
    const isContestActive = settings.yaldaton_contest_active !== "false";

    const [totalRegistered, totalSubmitted, showcaseRaw, myEntry] =
      await Promise.all([
        prisma.hackathonEntry.count(),
        prisma.hackathonEntry.count({
          where: { repoUrl: { not: null } },
        }),
        prisma.hackathonEntry.findMany({
          where: {
            status: { in: [HackathonStatus.APPROVED, HackathonStatus.WINNER] },
            repoUrl: { not: null },
          },
          orderBy: [{ finalScore: "desc" }, { submittedAt: "asc" }],
          select: {
            id: true,
            topicNumber: true,
            repoUrl: true,
            finalScore: true,
            multiplier: true,
            status: true,
            submittedAt: true,
            user: { select: { displayName: true, username: true } },
          },
        }),
        session
          ? prisma.hackathonEntry.findUnique({
              where: { userId: session.userId },
              select: {
                id: true,
                topicNumber: true,
                topicLockedAt: true,
                freeTopicProposal: true,
                proposalApproved: true,
                repoUrl: true,
                submittedAt: true,
                rubricScores: true,
                rawScore: true,
                multiplier: true,
                finalScore: true,
                status: true,
                judgeNote: true,
                createdAt: true,
              },
            })
          : null,
      ]);

    return NextResponse.json({
      schedule: { active: isContestActive, startAt: openAt, endAt: closeAt, serverNow: new Date().toISOString() },
      stats: { totalRegistered, totalSubmitted },
      myEntry,
      showcase: showcaseRaw.map((item) => ({
        id: item.id,
        topicNumber: item.topicNumber,
        repoUrl: item.repoUrl,
        finalScore: item.finalScore,
        multiplier: item.multiplier,
        status: item.status,
        submittedAt: item.submittedAt,
        authorName: item.user.displayName,
        username: item.user.username,
      })),
    });
  } catch (err) {
    console.error("GET /api/yaldaton error:", err);
    return NextResponse.json(
      { error: "خطا در بارگذاری اطلاعات یلداتون" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await getUserSession();
    if (!session) {
      return NextResponse.json(
        { error: "برای شرکت در یلداتون ابتدا وارد حساب کاربری خود شوید." },
        { status: 401 }
      );
    }


    const settingsMap = await getContestSettingsMap();
    if (settingsMap.yaldaton_contest_active === "false") {
      return NextResponse.json(
        { error: "هکاتون یلداتون در حال حاضر توسط مدیریت غیرفعال است." },
        { status: 403 }
      );
    }
    const openMs = Date.parse(settingsMap.yaldaton_start_at || "2026-12-16T00:00:00+03:30");
    const closeMs = Date.parse(settingsMap.yaldaton_end_at || "2026-12-23T23:59:59+03:30");
    if (Date.now() < openMs) {
      return NextResponse.json(
        { error: "ثبت‌نام یلداتون هنوز باز نشده است." },
        { status: 403 }
      );
    }
    if (Date.now() > closeMs) {
      return NextResponse.json(
        { error: "مهلت ثبت‌نام و ارسال پروژه یلداتون به پایان رسیده است." },
        { status: 403 }
      );
    }

    const body = await req.json();

    if (body?.action === "register") {
      const parsed = registerSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message || "اطلاعات ثبت‌نام نامعتبر است." },
          { status: 400 }
        );
      }

      const { topicNumber, freeTopicProposal } = parsed.data;
      const topic = getTopicByNumber(topicNumber);
      if (!topic) {
        return NextResponse.json({ error: "موضوع انتخاب‌شده معتبر نیست." }, { status: 400 });
      }

      if (topicNumber === 8 && (!freeTopicProposal || freeTopicProposal.length < 30)) {
        return NextResponse.json(
          { error: "برای موضوع آزاد یلدایی، نوشتن یک پاراگراف توضیح ایده (حداقل ۳۰ کاراکتر) الزامی است." },
          { status: 400 }
        );
      }

      const existing = await prisma.hackathonEntry.findUnique({
        where: { userId: session.userId },
      });

      const now = new Date();
      if (existing) {
        if (existing.repoUrl) {
          return NextResponse.json(
            { error: "پروژه شما قبلاً تحویل داده شده و امکان تغییر موضوع وجود ندارد." },
            { status: 403 }
          );
        }
        if (now > existing.topicLockedAt) {
          return NextResponse.json(
            { error: "مهلت ۲۴ ساعته تغییر موضوع به پایان رسیده است و موضوع شما قفل شده است." },
            { status: 403 }
          );
        }

        const updated = await prisma.hackathonEntry.update({
          where: { userId: session.userId },
          data: {
            topicNumber,
            multiplier: topic.multiplier,
            freeTopicProposal: topicNumber === 8 ? freeTopicProposal : null,
            proposalApproved: topicNumber === 8 ? false : true,
          },
        });

        return NextResponse.json({
          ok: true,
          entry: updated,
          message: "موضوع شما با موفقیت به‌روزرسانی شد.",
        });
      }

      const topicLockedAt = new Date(now.getTime() + 24 * 60 * 60 * 1000);
      const created = await prisma.hackathonEntry.create({
        data: {
          userId: session.userId,
          topicNumber,
          topicLockedAt,
          multiplier: topic.multiplier,
          freeTopicProposal: topicNumber === 8 ? freeTopicProposal : null,
          proposalApproved: topicNumber !== 8,
          status: HackathonStatus.REGISTERED,
        },
      });

      return NextResponse.json(
        {
          ok: true,
          entry: created,
          message: "ثبت‌نام شما در یلداتون انجام شد! تا ۲۴ ساعت آینده می‌توانید در صورت نیاز موضوع را تغییر دهید.",
        },
        { status: 201 }
      );
    }

    if (body?.action === "submit_repo") {
      const parsed = submitRepoSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message || "لینک ریپو نامعتبر است." },
          { status: 400 }
        );
      }

      const existing = await prisma.hackathonEntry.findUnique({
        where: { userId: session.userId },
      });
      if (!existing) {
        return NextResponse.json(
          { error: "ابتدا باید در یلداتون ثبت‌نام کرده و موضوع خود را انتخاب کنید." },
          { status: 400 }
        );
      }

      if (existing.repoUrl && existing.status !== HackathonStatus.REJECTED) {
        return NextResponse.json(
          { error: "لینک ریپو قبلاً ثبت شده و قابل تغییر نیست؛ کامیت‌های قبل از مهلت روی همین ریپو داوری می‌شوند." },
          { status: 409 }
        );
      }

      const updated = await prisma.hackathonEntry.update({
        where: { userId: session.userId },
        data: {
          repoUrl: parsed.data.repoUrl.replace(/\/$/, ""),
          submittedAt: new Date(),
          status: HackathonStatus.SUBMITTED,
        },
      });

      return NextResponse.json({
        ok: true,
        entry: updated,
        message: "لینک ریپوی گیت‌هاب با موفقیت ثبت شد! تا زمان پایان مهلت می‌توانید روی همین ریپو کامیت بزنید.",
      });
    }

    return NextResponse.json({ error: "عملیات نامعتبر است." }, { status: 400 });
  } catch (err) {
    console.error("POST /api/yaldaton error:", err);
    return NextResponse.json(
      { error: "خطا در ثبت اطلاعات یلداتون" },
      { status: 500 }
    );
  }
}
