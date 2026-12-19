import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { env, sessionSecret } from "@/lib/env";
import { ADMIN_COOKIE } from "@/lib/auth/cookie";
import { createSessionToken, readSessionToken } from "@/lib/auth/token";
import { verifyPassword } from "@/lib/admin/password";

const ADMIN_SESSION_SECONDS = 12 * 60 * 60;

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

export async function getAdmin(): Promise<{ email: string } | null> {
  const secret = adminSecret();
  if (!secret || !env.ADMIN_EMAIL) return null;
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  const payload = readSessionToken(token, secret);
  if (!payload || payload.sub !== env.ADMIN_EMAIL.toLowerCase()) return null;
  return { email: payload.sub };
}

export async function requireAdmin(nextPath = "/admin"): Promise<{ email: string }> {
  const admin = await getAdmin();
  if (!admin)
    redirect(
      nextPath === "/admin" ? "/admin/login" : `/admin/login?next=${encodeURIComponent(nextPath)}`,
    );
  return admin;
}

export async function assertAdmin(): Promise<void> {
  if (!(await getAdmin())) throw new Error("Sign in as admin first.");
}

export async function checkAdminCredentials(email: string, password: string): Promise<boolean> {
  const configured = env.ADMIN_EMAIL?.toLowerCase();
  if (!configured || !env.ADMIN_PASSWORD_HASH) return false;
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

export function safeAdminNext(raw: unknown): string {
  const value = typeof raw === "string" ? raw : "";
  if (!value.startsWith("/admin") || value.includes("\\")) return "/admin";
  const path = new URL(value, "https://admin.invalid");
  if (path.origin !== "https://admin.invalid" || (path.pathname !== "/admin" && !path.pathname.startsWith("/admin/")) || path.pathname === "/admin/login" || path.pathname.startsWith("/admin/login/")) return "/admin";
  return `${path.pathname}${path.search}${path.hash}`;
}
