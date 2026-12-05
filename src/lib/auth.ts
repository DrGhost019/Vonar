import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { prisma } from "./prisma";

const SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || "vonar-dev-fallback-secret-change-in-prod-2026"
);

export const USER_COOKIE = "vonar_user_session";
export const ADMIN_COOKIE = "vonar_admin_session";

export interface UserSessionPayload {
  userId: string;
  displayName: string;
}

export interface AdminSessionPayload {
  adminId: string;
  username: string;
  fullName: string;
  role: "SUPER_ADMIN" | "ADMIN";
}

export async function createUserSession(payload: UserSessionPayload) {
  const token = await new SignJWT({ ...payload, type: "user" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(SECRET);

  cookies().set(USER_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function getUserSession(): Promise<UserSessionPayload | null> {
  const token = cookies().get(USER_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, SECRET);
    if (payload.type !== "user" || typeof payload.userId !== "string") return null;
    return {
      userId: payload.userId,
      displayName: String(payload.displayName || "کاربر وُنار"),
    };
  } catch {
    return null;
  }
}

export async function createAdminSession(payload: AdminSessionPayload) {
  const token = await new SignJWT({ ...payload, type: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("12h")
    .sign(SECRET);

  cookies().set(ADMIN_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 60 * 60 * 12,
  });
}

export async function getAdminSession(): Promise<AdminSessionPayload | null> {
  const token = cookies().get(ADMIN_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, SECRET);
    if (payload.type !== "admin" || typeof payload.adminId !== "string") return null;
    const admin = await prisma.admin.findUnique({
      where: { id: payload.adminId },
      select: { id: true, username: true, fullName: true, role: true, isActive: true },
    });
    if (!admin || !admin.isActive) return null;
    return {
      adminId: admin.id,
      username: admin.username,
      fullName: admin.fullName,
      role: admin.role,
    };
  } catch {
    return null;
  }
}

export function clearUserSession() {
  cookies().delete(USER_COOKIE);
}

export function clearAdminSession() {
  cookies().delete(ADMIN_COOKIE);
}
