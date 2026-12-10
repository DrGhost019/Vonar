import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { clearAdminSession, createUserSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams, origin } = new URL(req.url);
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || origin).replace(/\/$/, "");
  const code = searchParams.get("code");
  const state = searchParams.get("state");

  const cookieStore = cookies();
  const savedState = cookieStore.get("vonar_google_oauth_state")?.value;
  const nextPath = cookieStore.get("vonar_google_oauth_next")?.value || "/";

  cookieStore.delete("vonar_google_oauth_state");
  cookieStore.delete("vonar_google_oauth_next");

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    return NextResponse.redirect(`${baseUrl}/auth?error=google_not_configured`);
  }

  if (!code || !state || !savedState || state !== savedState) {
    return NextResponse.redirect(`${baseUrl}/auth?error=google_state_invalid`);
  }

  try {
    const redirectUri = `${baseUrl}/api/auth/google/callback`;
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    const tokenData = await tokenRes.json();
    if (!tokenRes.ok || !tokenData.access_token) {
      return NextResponse.redirect(`${baseUrl}/auth?error=google_token_failed`);
    }

    const profileRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    const profile = await profileRes.json();
    if (!profileRes.ok || !profile.sub) {
      return NextResponse.redirect(`${baseUrl}/auth?error=google_profile_failed`);
    }

    const googleId = String(profile.sub);
    const emailVerified = profile.email_verified === true;
    const email = profile.email && emailVerified ? String(profile.email).toLowerCase() : null;
    const displayName = String(profile.name || email?.split("@")[0] || "کاربر وُنار");
    const avatarUrl = profile.picture ? String(profile.picture) : null;

    let user = await prisma.user.findFirst({
      where: {
        OR: [{ googleId }, ...(email ? [{ email }] : [])],
      },
    });

    if (user) {
      user = await prisma.user.update({
        where: { id: user.id },
        data: {
          googleId: user.googleId || googleId,
          avatarUrl: avatarUrl || user.avatarUrl,
          email: user.email || email,
        },
      });
    } else {
      const baseUsername = (email?.split("@")[0] || "user")
        .replace(/[^a-zA-Z0-9._-]/g, "")
        .slice(0, 18) || "vonar_user";
      const suffix = Math.floor(1000 + Math.random() * 9000);
      const username = `${baseUsername}_${suffix}`.toLowerCase();

      user = await prisma.user.create({
        data: {
          displayName,
          username,
          email,
          googleId,
          avatarUrl,
        },
      });
    }

    clearAdminSession();
    await createUserSession({
      userId: user.id,
      displayName: user.displayName,
    });

    return NextResponse.redirect(`${baseUrl}${nextPath.startsWith("/") ? nextPath : "/"}`);
  } catch (err) {
    console.error("Google OAuth callback error:", err);
    return NextResponse.redirect(`${baseUrl}/auth?error=google_failed`);
  }
}
