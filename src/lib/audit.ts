import { prisma } from "./prisma";
import type { Prisma } from "@prisma/client";

export async function logAdminAction(params: {
  adminId: string;
  action: string;
  targetType: string;
  targetId?: string;
  details?: Prisma.InputJsonValue;
  ipAddress?: string;
}) {
  try {
    await prisma.adminActivityLog.create({
      data: {
        adminId: params.adminId,
        action: params.action,
        targetType: params.targetType,
        targetId: params.targetId,
        details: params.details,
        ipAddress: params.ipAddress,
      },
    });
  } catch (err) {
    console.error("Failed to record admin activity log:", err);
  }
}
