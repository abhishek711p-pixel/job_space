import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { env, sessionSecret } from "@/lib/env";
import { SESSION_COOKIE } from "@/lib/auth/cookie";
import { signInHref } from "@/lib/auth/next-path";
import { createSessionToken, readSessionToken, SESSION_TTL_SECONDS } from "@/lib/auth/token";
import { photoUrlFor } from "@/lib/services/photo";

const userSelect = {
  id: true,
  phone: true,
  email: true,
  name: true,
  careerStage: true,
  whatsappOptIn: true,
  theme: true,
  college: true,
  gradYear: true,
  city: true,
  isInternalStudent: true,
  sessionVersion: true,
  photoVersion: true,
  oauthPhotoUrl: true,
  createdAt: true,
  profile: { select: { completedAt: true } },
} as const;

export type SessionUser = {
  id: string;
  phone: string | null;
  email: string | null;
  name: string | null;
  careerStage: "STUDENT" | "WORKING" | "BETWEEN_JOBS" | null;
  whatsappOptIn: boolean;
  theme: "LIGHT" | "DARK" | null;
  college: string | null;
  gradYear: number | null;
  city: string | null;
  isInternalStudent: boolean;
  createdAt: Date;
  profileDone: boolean;
  /** Uploaded photo, else the sign-in picture, else null (initials are shown). */
  photoUrl: string | null;
};

export const getSessionUser = cache(async function getSessionUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const payload = readSessionToken(token, sessionSecret);
  if (!payload) return null;

  const user = await prisma.user.findUnique({ where: { id: payload.sub }, select: userSelect });
  // Bumping sessionVersion signs the user out on every device.
  if (!user || user.sessionVersion !== payload.v) return null;

  return {
    id: user.id,
    phone: user.phone,
    email: user.email,
    name: user.name,
    careerStage: user.careerStage,
    whatsappOptIn: user.whatsappOptIn,
    theme: user.theme,
    college: user.college,
    gradYear: user.gradYear,
    city: user.city,
    isInternalStudent: user.isInternalStudent,
    createdAt: user.createdAt,
    profileDone: Boolean(user.profile?.completedAt),
    photoUrl: photoUrlFor(user),
  };
});

export function finishSignUpHref(nextPath: string): string {
  if (!nextPath || nextPath === "/" || nextPath === "/profile") return "/profile/career";
  return `/profile/career?next=${encodeURIComponent(nextPath)}`;
}

export async function requireUser(
  nextPath: string,
  { allowUnfinished = false }: { allowUnfinished?: boolean } = {},
): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect(signInHref(nextPath));
  if (!allowUnfinished && user.name && !user.profileDone) redirect(finishSignUpHref(nextPath));
  return user;
}

export function sessionCookie(userId: string, version: number) {
  return {
    name: SESSION_COOKIE,
    value: createSessionToken(userId, version, sessionSecret),
    options: {
      httpOnly: true,
      secure: env.NODE_ENV === "production",
      sameSite: "lax" as const,
      path: "/",
      maxAge: SESSION_TTL_SECONDS,
    },
  };
}

export async function startSession(userId: string, version: number) {
  const cookie = sessionCookie(userId, version);
  (await cookies()).set(cookie.name, cookie.value, cookie.options);
}

export async function endSession() {
  (await cookies()).delete(SESSION_COOKIE);
}
