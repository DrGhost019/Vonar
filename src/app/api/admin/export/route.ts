import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

function csvEscape(v: unknown): string {
  const str = String(v ?? "").replace(/"/g, '""');
  return `"${str}"`;
}

export async function GET(req: Request) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "دسترسی غیرمجاز" }, { status: 401 });

  const type = new URL(req.url).searchParams.get("type") || "eligible-photos";
  let rows: string[][] = [];
  let filename = "vonar-export.csv";

  if (type === "eligible-photos") {
    filename = "vonar-eligible-photo-participants.csv";
    const entries = await prisma.photoContestEntry.findMany({
      where: { isEligible: true },
      include: { user: true, submission: true },
    });
    rows = [
      ["نام نمایشی", "شماره تلفن", "عنوان عکس", "وضعیت برنده", "تاریخ ثبت"],
      ...entries.map((e) => [
        e.user.displayName,
        e.user.phone,
        e.submission.title || "",
        e.isWinner ? "برنده" : "واجد شرایط",
        e.createdAt.toISOString(),
      ]),
    ];
  } else if (type === "riddle-leaderboard") {
    filename = "vonar-riddle-leaderboard.csv";
    const scores = await prisma.riddleScore.findMany({
      orderBy: [{ totalPoints: "desc" }, { totalTimeMs: "asc" }],
      include: { user: true },
    });
    rows = [
      ["رتبه", "نام نمایشی", "شماره تلفن", "پاسخ صحیح", "امتیاز کل", "برنده"],
      ...scores.map((s, i) => [
        String(i + 1),
        s.user.displayName,
        s.user.phone,
        String(s.correctCount),
        String(s.totalPoints),
        s.isWinner ? "بله" : "خیر",
      ]),
    ];
  }

  const csv = "\uFEFF" + rows.map((r) => r.map(csvEscape).join(",")).join("\n");
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
