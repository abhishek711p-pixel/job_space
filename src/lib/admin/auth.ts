import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { env, sessionSecret } from "@/lib/env";
import { ADMIN_COOKIE } from "@/lib/auth/cookie";
import { createSessionToken, readSessionToken } from "@/lib/auth/token";
import { verifyPassword } from "@/lib/admin/password";

/** An admin session lasts a working day, then sign in again. */
export const ADMIN_SESSION_SECONDS = 12 * 60 * 60;

/**
 * Signs admin sessions. Separate from learner sessions, and includes the
 * password hash, so changing the admin password signs every admin out.
 */
function adminSecret(): string | null {
  if (!env.ADMIN_EMAIL || !env.ADMIN_PASSWORD_HASH) return null;
  return createHash("sha256")
    .update(`admin:${sessionSecret}:${env.ADMIN_PASSWORD_HASH}`)
    .digest("hex");
}

export function isAdminLoginConfigured(): boolean {
  return adminSecret() !== null;
}

function sameText(a: string, b: string): boolean {
  const left = createHash("sha256").update(a).digest();
  const right = createHash("sha256").update(b).digest();
  return timingSafeEqual(left, right);
}

/** The signed in admin, or null. Verified on the server every time; the cookie alone means nothing. */
export async function getAdmin(): Promise<{ email: string } | null> {
  const secret = adminSecret();
  if (!secret || !env.ADMIN_EMAIL) return null;
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  const payload = readSessionToken(token, secret);
  if (!payload || payload.sub !== env.ADMIN_EMAIL.toLowerCase()) return null;
  return { email: payload.sub };
}

/** For admin pages. Signed out visitors go to the admin sign in page. */
export async function requireAdmin(nextPath = "/admin"): Promise<{ email: string }> {
  const admin = await getAdmin();
  if (!admin) redirect(`/admin/login?next=${encodeURIComponent(nextPath)}`);
  return admin;
}

/** For admin server actions: they can be called directly, so each one checks. */
export async function assertAdmin(): Promise<void> {
  if (!(await getAdmin())) throw new Error("Sign in as admin first.");
}

export async function checkAdminCredentials(email: string, password: string): Promise<boolean> {
  const configured = env.ADMIN_EMAIL?.toLowerCase();
  if (!configured || !env.ADMIN_PASSWORD_HASH) return false;
  // Always check the password, so a wrong email takes as long as a wrong password.
  const passwordOk = await verifyPassword(password, env.ADMIN_PASSWORD_HASH);
  const emailOk = sameText(email.trim().toLowerCase(), configured);
  return passwordOk && emailOk;
}

export async function startAdminSession(): Promise<void> {
  const secret = adminSecret();
  if (!secret || !env.ADMIN_EMAIL) throw new Error("Admin login is not set up.");
  (await cookies()).set(
    ADMIN_COOKIE,
    createSessionToken(env.ADMIN_EMAIL.toLowerCase(), 0, secret, undefined, ADMIN_SESSION_SECONDS),
    {
      httpOnly: true,
      secure: env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/admin",
      maxAge: ADMIN_SESSION_SECONDS,
    },
  );
}

export async function endAdminSession(): Promise<void> {
  (await cookies()).set(ADMIN_COOKIE, "", { path: "/admin", maxAge: 0 });
}

/** Only admin pages are allowed as the place to land after sign in. */
export function safeAdminNext(raw: unknown): string {
  const value = typeof raw === "string" ? raw : "";
  if (!value.startsWith("/admin") || value.startsWith("//") || value.startsWith("/admin/login")) {
    return "/admin";
  }
  return value;
}
