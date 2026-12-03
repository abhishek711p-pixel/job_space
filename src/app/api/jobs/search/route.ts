import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { EXPERIENCE_BANDS, JOB_TYPES } from "@/lib/constants";
import { searchTopJobs } from "@/lib/services/job-search";
import { searchParamsToObject } from "@/lib/utils";

const querySchema = z.object({
  // Longer input is cut to 80 characters by normalizeTopSearch, not rejected.
  q: z.string().trim().min(1).max(500),
  location: z.string().trim().max(60).optional(),
  experience: z.enum(EXPERIENCE_BANDS).optional(),
  type: z.enum(JOB_TYPES).optional(),
});

/**
 * GET /api/jobs/search?q=data&location=Bengaluru
 * The 5 most relevant open jobs for the home page search box, plus how many match in all.
 */
export async function GET(req: NextRequest) {
  const parsed = querySchema.safeParse(searchParamsToObject(req.nextUrl.searchParams));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Type a role, skill or company to search." },
      { status: 400 },
    );
  }
  const { q, ...filters } = parsed.data;

  try {
    const result = await searchTopJobs(q, filters);
    const body = result ?? { query: "", total: 0, totalIsCapped: false, data: [] };
    return NextResponse.json(body, {
      headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=120" },
    });
  } catch (error) {
    console.error("[search] top jobs failed:", error);
    return NextResponse.json({ error: "Search is not available right now." }, { status: 500 });
  }
}
