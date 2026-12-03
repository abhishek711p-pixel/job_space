import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth/session";
import { applicationRecordsFor } from "@/lib/services/applications";

/** Per-user data: never stored by a browser or a shared cache. */
const PRIVATE = { "Cache-Control": "private, no-store" } as const;

/**
 * GET /api/me/applications
 * The signed-in learner's applications: { data: [{ jobId, status, appliedAt }] }.
 * The user comes from the session cookie only; 401 without one.
 */
export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json(
      { error: "Sign in to see your applications." },
      { status: 401, headers: PRIVATE },
    );
  }
  try {
    const data = await applicationRecordsFor(user.id);
    return NextResponse.json({ data }, { headers: PRIVATE });
  } catch (error) {
    console.error("[applications] list failed:", error);
    return NextResponse.json(
      { error: "Couldn't load your applications." },
      { status: 500, headers: PRIVATE },
    );
  }
}
