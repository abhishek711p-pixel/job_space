import { NextResponse, connection } from "next/server";
import { cronAuthorized } from "@/lib/cron";
import { runResultChecks } from "@/lib/services/lineupx-rounds";

export const maxDuration = 300;

export async function POST(req: Request) {
  await connection();
  if (!cronAuthorized(req)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(await runResultChecks({ maxMs: 240_000 }));
}
