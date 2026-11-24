import { NextResponse, connection } from "next/server";
import { cronAuthorized } from "@/lib/cron";
import { runCodingSync } from "@/lib/services/coding";

export const maxDuration = 300;

export async function POST(req: Request) {
  await connection();
  if (!cronAuthorized(req)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const run = await runCodingSync({ maxMs: 240_000 });
  return NextResponse.json(run);
}
