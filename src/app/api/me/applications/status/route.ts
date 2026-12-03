import { NextResponse, type NextRequest } from "next/server";
import { getSessionUser } from "@/lib/auth/session";
import { applicationStatusFor, STATUS_LOOKUP_MAX } from "@/lib/services/applications";

/** Per-user data: never stored by a browser or a shared cache. */
const PRIVATE = { "Cache-Control": "private, no-store" } as const;

/**
 * GET /api/me/applications/status?jobIds=a,b,c
 * Whether the signed-in learner applied to each job: { applied: { [jobId]: status } }.
 * Jobs they haven't applied to are absent. One job works the same way (?jobIds=a).
 * The user comes from the session cookie only. Signed out, nothing is applied, so
 * the answer is an empty map (no error in a visitor's console on every job list).
 */
export async function GET(req: NextRequest) {
  const raw = req.nextUrl.searchParams.get("jobIds") ?? "";
  const jobIds = raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (jobIds.length === 0 || jobIds.length > STATUS_LOOKUP_MAX) {
    return NextResponse.json(
      { error: `Pass 1 to ${STATUS_LOOKUP_MAX} job ids.` },
      { status: 400, headers: PRIVATE },
    );
  }

  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ applied: {} }, { headers: PRIVATE });
  }
  try {
    const applied = await applicationStatusFor(user.id, jobIds);
    return NextResponse.json({ applied }, { headers: PRIVATE });
  } catch (error) {
    console.error("[applications] status failed:", error);
    return NextResponse.json(
      { error: "Couldn't check applications." },
      { status: 500, headers: PRIVATE },
    );
  }
}
