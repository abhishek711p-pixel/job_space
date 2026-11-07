import { connection } from "next/server";
import { prisma } from "@/lib/db";

/**
 * Health check for the AWS load balancer. 200 when the app can reach the
 * database, 503 when it can't, so the balancer stops sending traffic here.
 */
export async function GET() {
  await connection();
  const started = Date.now();
  try {
    await prisma.$queryRaw`SELECT 1`;
    return Response.json(
      { ok: true, dbMs: Date.now() - started },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return Response.json(
      { ok: false, error: "database unreachable" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
