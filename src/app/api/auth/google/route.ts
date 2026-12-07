import { NextRequest, NextResponse } from "next/server";
import { fetchWithTimeout } from "@/lib/rss";
import { createSessionToken, SESSION_COOKIE_NAME } from "@/lib/session";
import type { AuthUser } from "@/lib/types";

interface GoogleTokenInfo {
  sub?: string;
  email?: string;
  email_verified?: string | boolean;
  name?: string;
  picture?: string;
  aud?: string;
  exp?: string;
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      credential?: string;
      clientId?: string;
    };

    const credential = body?.credential?.trim();
    if (!credential) {
      return NextResponse.json(
        { error: "Missing Google ID token credential." },
        { status: 400 }
      );
    }

    const verifyRes = await fetchWithTimeout(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`,
      { timeoutMs: 5000 }
    );

    if (!verifyRes.ok) {
      return NextResponse.json(
        { error: "Google token verification failed. Please sign in again." },
        { status: 401 }
      );
    }

    const info = (await verifyRes.json()) as GoogleTokenInfo;
    if (!info.sub || !info.email) {
      return NextResponse.json(
        { error: "Google token payload missing account identity." },
        { status: 401 }
      );
    }

    const configuredClientId =
      process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || body.clientId;
    if (configuredClientId && info.aud && info.aud !== configuredClientId) {
      return NextResponse.json(
        { error: "Google Client ID audience mismatch." },
        { status: 401 }
      );
    }

    const user: AuthUser = {
      id: info.sub,
      name: info.name || info.email.split("@")[0],
      email: info.email,
      picture: info.picture,
      provider: "google",
    };

    const token = createSessionToken(user);
    const response = NextResponse.json({ user });
    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 14,
    });

    return response;
  } catch {
    return NextResponse.json(
      { error: "Unable to complete Google sign-in right now." },
      { status: 500 }
    );
  }
}
