import "server-only";
import { timingSafeEqual } from "node:crypto";
import { env } from "@/lib/env";

// Temporary: replaced by OTP login + admin role check once auth is built.
export function isAdminRequest(req: Request): boolean {
  const provided = req.headers.get("x-admin-key");
  if (!provided) return false;

  const a = Buffer.from(provided);
  const b = Buffer.from(env.ADMIN_API_KEY);
  return a.length === b.length && timingSafeEqual(a, b);
}
