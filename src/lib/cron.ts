import "server-only";
import { timingSafeEqual } from "node:crypto";
import { env } from "@/lib/env";

export function cronAuthorized(req: Request): boolean {
  if (!env.CRON_SECRET) return false;
  const given = Buffer.from(req.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${env.CRON_SECRET}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}
