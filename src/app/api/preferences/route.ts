import { NextRequest, NextResponse } from "next/server";
import {
  getUserPreferences,
  saveUserPreferences,
} from "@/lib/preferencesStore";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/session";
import type { UserPreferences } from "@/lib/types";

export async function GET(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const user = verifySessionToken(token);
  if (!user) {
    return NextResponse.json({
      authenticated: false,
      preferences: null,
    });
  }

  const preferences = await getUserPreferences(user.id);
  return NextResponse.json({
    authenticated: true,
    userId: user.id,
    preferences,
  });
}

export async function POST(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const user = verifySessionToken(token);
  if (!user) {
    return NextResponse.json(
      { error: "Sign in with Google to save preferences to your account." },
      { status: 401 }
    );
  }

  try {
    const body = (await request.json()) as Partial<UserPreferences>;
    const saved = await saveUserPreferences(user.id, body);
    return NextResponse.json({
      saved: true,
      preferences: saved,
    });
  } catch {
    return NextResponse.json(
      { error: "Invalid preferences payload." },
      { status: 400 }
    );
  }
}
