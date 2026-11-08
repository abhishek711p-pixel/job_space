import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { env, sessionSecret } from "@/lib/env";
import { SESSION_COOKIE } from "@/lib/auth/cookie";
import { signInHref } from "@/lib/auth/next-path";
import { createSessionToken, readSessionToken, SESSION_TTL_SECONDS } from "@/lib/auth/token";

const userSelect = {
  id: true,
  phone: true,
  email: true,
  name: true,
  careerStage: true,
  whatsappOptIn: true,
  college: true,
  gradYear: true,
  city: true,
  isInternalStudent: true,
  sessionVersion: true,
  createdAt: true,
} as const;

export type SessionUser = {
  id: string;
  phone: string;
  email: string | null;
  name: string | null;
  careerStage: "STUDENT" | "WORKING" | "BETWEEN_JOBS" | null;
  whatsappOptIn: boolean;
  college: string | null;
  gradYear: number | null;
  city: string | null;
  isInternalStudent: boolean;
  createdAt: Date;
};

/**
 * The signed in user, or null. The server is the authority: the token alone is never trusted.
 * Wrapped in cache() so one request looks the user up once, however many places ask.
 */
export const getSessionUser = cache(async function getSessionUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const payload = readSessionToken(token, sessionSecret);
  if (!payload) return null;

  const user = await prisma.user.findUnique({ where: { id: payload.sub }, select: userSelect });
  // A bumped sessionVersion signs the user out everywhere.
  if (!user || user.sessionVersion !== payload.v) return null;

  return {
    id: user.id,
    phone: user.phone,
    email: user.email,
    name: user.name,
    careerStage: user.careerStage,
    whatsappOptIn: user.whatsappOptIn,
    college: user.college,
    gradYear: user.gradYear,
    city: user.city,
    isInternalStudent: user.isInternalStudent,
    createdAt: user.createdAt,
  };
});

/** For pages that need a signed in user. Signed out visitors go to sign in and come back here. */
export async function requireUser(nextPath: string): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect(signInHref(nextPath));
  return user;
}

export async function startSession(userId: string, version: number) {
  (await cookies()).set(SESSION_COOKIE, createSessionToken(userId, version, sessionSecret), {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function endSession() {
  (await cookies()).delete(SESSION_COOKIE);
}
