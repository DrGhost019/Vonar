import { NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { getAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "دسترسی غیرمجاز" }, { status: 401 });
  }

  const type = new URL(req.url).searchParams.get("type") || "eligible-photos";
  let rows: Array<Array<string | number>> = [];
  let sheetName = "Export";
  let filename = "vonar-export.xlsx";
  let colWidths: Array<{ wch: number }> = [];

  if (type === "eligible-photos") {
    sheetName = "شرکت‌کنندگان عکس یلدایی";
    filename = "vonar-eligible-photo-participants.xlsx";
    const entries = await prisma.photoContestEntry.findMany({
      where: { isEligible: true },
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { displayName: true, username: true, email: true } },
        submission: { select: { title: true } },
      },
    });

    rows = [
      ["نام نمایشی", "نام کاربری", "ایمیل", "عنوان عکس", "وضعیت", "تاریخ ثبت"],
      ...entries.map((e) => [
        e.user.displayName,
        e.user.username || "—",
        e.user.email || "—",
        e.submission.title || "بدون عنوان",
        e.isWinner ? "برنده" : "واجد شرایط",
        new Date(e.createdAt).toLocaleString("fa-IR"),
      ]),
    ];
    colWidths = [
      { wch: 24 },
      { wch: 20 },
      { wch: 28 },
      { wch: 28 },
      { wch: 16 },
      { wch: 22 },
    ];
  } else if (type === "riddle-leaderboard" || type === "yaldaton-leaderboard") {
    sheetName = "جدول امتیازات یلداتون";
    filename = "vonar-yaldaton-leaderboard.xlsx";
    const entries = await prisma.hackathonEntry.findMany({
      orderBy: [{ finalScore: "desc" }, { createdAt: "asc" }],
      include: {
        user: { select: { displayName: true, username: true, email: true } },
      },
    });

    rows = [
      [
        "رتبه",
        "نام نمایشی",
        "نام کاربری",
        "ایمیل",
        "شماره چالش",
        "ضریب",
        "امتیاز خام",
        "امتیاز نهایی",
        "وضعیت",
        "لینک ریپو",
      ],
      ...entries.map((e, i) => [
        i + 1,
        e.user.displayName,
        e.user.username || "—",
        e.user.email || "—",
        e.topicNumber,
        e.multiplier,
        e.rawScore ?? 0,
        e.finalScore ?? 0,
        e.status,
        e.repoUrl || "—",
      ]),
    ];
    colWidths = [
      { wch: 8 },
      { wch: 22 },
      { wch: 18 },
      { wch: 28 },
      { wch: 14 },
      { wch: 10 },
      { wch: 12 },
      { wch: 14 },
      { wch: 16 },
      { wch: 42 },
    ];
  }

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws["!cols"] = colWidths;
  if (!wb.Workbook) wb.Workbook = {};
  wb.Workbook.Views = [{ RTL: true }];
  XLSX.utils.book_append_sheet(wb, ws, sheetName);

  const buffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
