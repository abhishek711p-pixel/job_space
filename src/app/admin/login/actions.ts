"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import {
  checkAdminCredentials,
  endAdminSession,
  isAdminLoginConfigured,
  safeAdminNext,
  startAdminSession,
} from "@/lib/admin/auth";
import { MAX_PASSWORD_LENGTH } from "@/lib/admin/password";
import { clientIp } from "@/lib/client-ip";
import { hitRateLimit, LIMITS, retryText } from "@/lib/rate-limit";

export type AdminLoginState = { message?: string; email?: string };

const loginSchema = z.object({
  email: z.string().trim().max(200),
  password: z.string().min(1).max(MAX_PASSWORD_LENGTH),
});

export async function adminLoginAction(
  _prev: AdminLoginState,
  formData: FormData,
): Promise<AdminLoginState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  const email = typeof formData.get("email") === "string" ? String(formData.get("email")) : "";
  if (!parsed.success) return { message: "Enter your email and password.", email };

  if (!isAdminLoginConfigured()) {
    return { message: "Admin login isn't set up on this server yet.", email };
  }

  const limit = await hitRateLimit(`admin-login:ip:${await clientIp()}`, LIMITS.adminLoginPerIp);
  if (!limit.ok) {
    return { message: `Too many attempts. ${retryText(limit.retryInSeconds)}`, email };
  }

  if (!(await checkAdminCredentials(parsed.data.email, parsed.data.password))) {
    // Same message for a wrong email or a wrong password.
    return { message: "That email and password don't match.", email };
  }

  await startAdminSession();
  redirect(safeAdminNext(formData.get("next")));
}

export async function adminLogoutAction(): Promise<void> {
  await endAdminSession();
  redirect("/admin/login");
}
