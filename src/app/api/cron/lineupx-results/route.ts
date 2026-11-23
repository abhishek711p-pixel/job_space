import { timingSafeEqual } from "node:crypto";
import { NextResponse, connection } from "next/server";
import { env } from "@/lib/env";
import { runResultChecks } from "@/lib/services/lineupx-rounds";

/**
 * Reads Qualification round results from LineupX and declares them. Call every 5 minutes
 * from a scheduler (AWS EventBridge) with "Authorization: Bearer <CRON_SECRET>".
 * Off without CRON_SECRET, or without the LineupX key and test ids.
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
  return NextResponse.json(await runResultChecks({ maxMs: 240_000 }));
}
