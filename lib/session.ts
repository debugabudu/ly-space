import { getIronSession, type SessionOptions } from "iron-session";
import { cookies } from "next/headers";
import type { NextRequest, NextResponse } from "next/server";
import type { SessionData } from "@/lib/types";

const NINETY_DAYS_SECONDS = 60 * 60 * 24 * 90;

function getSessionPassword(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET must be at least 32 characters");
  }
  return secret;
}

let cachedSessionOptions: SessionOptions | null = null;

export function getSessionOptions(): SessionOptions {
  if (!cachedSessionOptions) {
    cachedSessionOptions = {
      password: getSessionPassword(),
      cookieName: "ly-space-session",
      cookieOptions: {
        secure: process.env.NODE_ENV === "production",
        httpOnly: true,
        sameSite: "lax",
        maxAge: NINETY_DAYS_SECONDS,
        path: "/",
      },
    };
  }
  return cachedSessionOptions;
}

export async function getSession() {
  return getIronSession<SessionData>(await cookies(), getSessionOptions());
}

export async function getSessionFromRequest(
  request: NextRequest,
  response: NextResponse,
) {
  return getIronSession<SessionData>(request, response, getSessionOptions());
}

export async function isAuthenticated(): Promise<boolean> {
  if (!process.env.SESSION_SECRET) {
    return false;
  }
  const session = await getSession();
  return Boolean(session.isLoggedIn);
}

export async function logout(): Promise<void> {
  const session = await getSession();
  session.destroy();
}
