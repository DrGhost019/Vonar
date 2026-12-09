import { NextResponse } from "next/server";
import { PhotoStatus } from "@prisma/client";
import { z } from "zod";
import { getAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logAdminAction } from "@/lib/audit";
import { deleteUploadedPhoto } from "@/lib/storage";
import { getClientIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "دسترسی غیرمجاز" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const q = (searchParams.get("q") || "").trim();

  const photos = await prisma.photoSubmission.findMany({
    where: {
      ...(status && ["PENDING", "APPROVED", "REJECTED"].includes(status)
        ? { status: status as PhotoStatus }
        : {}),
      ...(q
        ? {
            OR: [
              { title: { contains: q, mode: "insensitive" } },
              { user: { displayName: { contains: q, mode: "insensitive" } } },
              { user: { username: { contains: q, mode: "insensitive" } } },
              { user: { email: { contains: q, mode: "insensitive" } } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
    include: {
      user: { select: { id: true, displayName: true, username: true, email: true } },
      reviewedBy: { select: { fullName: true } },
    },
  });

  return NextResponse.json({ photos });
}

const patchSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["APPROVED", "REJECTED"]),
  rejectionReason: z.string().max(300).optional(),
});

export async function PATCH(req: Request) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "دسترسی غیرمجاز" }, { status: 401 });

  const body = await req.json();
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "پارامترهای ورودی نامعتبر است" }, { status: 400 });
  }

  const updated = await prisma.$transaction(async (tx) => {
    const sub = await tx.photoSubmission.update({
      where: { id: parsed.data.id },
      data: {
        status: parsed.data.status,
        rejectionReason: parsed.data.status === "REJECTED" ? parsed.data.rejectionReason || "عدم تطابق با قوانین مسابقه" : null,
        reviewedById: admin.adminId,
        reviewedAt: new Date(),
      },
    });

    await tx.photoContestEntry.upsert({
      where: { userId: sub.userId },
      update: {
        submissionId: sub.id,
        isEligible: parsed.data.status === "APPROVED",
      },
      create: {
        userId: sub.userId,
        submissionId: sub.id,
        isEligible: parsed.data.status === "APPROVED",
      },
    });

    return sub;
  });

  await logAdminAction({
    adminId: admin.adminId,
    action: parsed.data.status === "APPROVED" ? "PHOTO_APPROVED" : "PHOTO_REJECTED",
    targetType: "PhotoSubmission",
    targetId: updated.id,
    details: { reason: parsed.data.rejectionReason || null },
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ ok: true, photo: updated });
}

export async function DELETE(req: Request) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "دسترسی غیرمجاز" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "شناسه عکس مشخص نیست" }, { status: 400 });

  const photo = await prisma.photoSubmission.findUnique({ where: { id } });
  if (!photo) return NextResponse.json({ error: "عکس یافت نشد" }, { status: 404 });

  await prisma.photoSubmission.delete({ where: { id } });
  await deleteUploadedPhoto(photo.imageUrl);

  await logAdminAction({
    adminId: admin.adminId,
    action: "PHOTO_DELETED",
    targetType: "PhotoSubmission",
    targetId: id,
    details: { imageUrl: photo.imageUrl },
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ ok: true });
}
