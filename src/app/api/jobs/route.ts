import { JOB_DESCRIPTION_REQUIRED } from "@/lib/services/jobs";
import { NextResponse, type NextRequest } from "next/server";
import { revalidateTag } from "next/cache";
import { createJobSchema, jobQuerySchema } from "@/lib/validators/job";
import { createJob, getJobCount, JOBS_CACHE_TAG, listJobsCached } from "@/lib/services/jobs";
import { isAdminRequest } from "@/lib/auth/admin";
import { searchParamsToObject } from "@/lib/utils";

export async function GET(req: NextRequest) {
  const parsed = jobQuerySchema.safeParse(searchParamsToObject(req.nextUrl.searchParams));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid query", issues: parsed.error.issues },
      { status: 400 },
    );
  }
  const result = req.nextUrl.searchParams.get("countOnly") === "1"
    ? { pagination: await getJobCount(parsed.data) }
    : await listJobsCached(parsed.data);
  return NextResponse.json(result, {
    headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=120" },
  });
}

export async function POST(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const parsed = createJobSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid job data", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  try {
    const job = await createJob(parsed.data);
    revalidateTag(JOBS_CACHE_TAG, { expire: 0 });
    return NextResponse.json({ data: job }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message === JOB_DESCRIPTION_REQUIRED) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    if (err instanceof Error && err.message === "CATEGORY_NOT_FOUND") {
      return NextResponse.json({ error: "Category not found" }, { status: 400 });
    }
    if (err instanceof Error && err.message === "CENTRES_REQUIRED") {
      return NextResponse.json(
        { error: "Offline rounds need at least one active centre in centreIds" },
        { status: 400 },
      );
    }
    throw err;
  }
}
