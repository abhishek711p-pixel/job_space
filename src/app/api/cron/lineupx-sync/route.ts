import { timingSafeEqual } from "node:crypto";
import { NextResponse, connection } from "next/server";
import { env } from "@/lib/env";
import { runCodingSync } from "@/lib/services/coding";

/**
 * Sends queued coding profiles to LineupX. Call every few minutes from a scheduler
 * (AWS EventBridge) with "Authorization: Bearer <CRON_SECRET>". Off without CRON_SECRET.
 */
export const maxDuration = 300;

function authorized(req: Request): boolean {
  if (!env.CRON_SECRET) return false;
  const given = Buffer.from(req.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${env.CRON_SECRET}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export async function POST(req: Request) {
  await connection();
  if (!authorized(req)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const run = await runCodingSync({ maxMs: 240_000 });
  return NextResponse.json(run);
}
