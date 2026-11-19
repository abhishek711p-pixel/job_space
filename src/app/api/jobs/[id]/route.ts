import { NextResponse, type NextRequest } from "next/server";
import { revalidateTag } from "next/cache";
import { updateJobSchema } from "@/lib/validators/job";
import { getJobById, JOBS_CACHE_TAG, updateJob } from "@/lib/services/jobs";
import { isAdminRequest } from "@/lib/auth/admin";

type Context = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: Context) {
  const { id } = await params;
  const isAdmin = isAdminRequest(req);
  const job = await getJobById(id, isAdmin);
  if (!job) return NextResponse.json({ error: "Job not found" }, { status: 404 });
  return NextResponse.json(
    { data: job },
    {
      headers: {
        "Cache-Control": isAdmin
          ? "private, no-store"
          : "public, s-maxage=60, stale-while-revalidate=300",
      },
    },
  );
}

export async function PATCH(req: NextRequest, { params }: Context) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const body = await req.json().catch(() => null);
  const parsed = updateJobSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid job data", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  try {
    const job = await updateJob(id, parsed.data);
    if (!job) return NextResponse.json({ error: "Job not found" }, { status: 404 });
    revalidateTag(JOBS_CACHE_TAG, { expire: 0 });
    return NextResponse.json({ data: job });
  } catch (err) {
    if (err instanceof Error && err.message === "CATEGORY_NOT_FOUND") {
      return NextResponse.json({ error: "Category not found" }, { status: 400 });
    }
    if (err instanceof Error && err.message === "PAY_REQUIRED") {
      return NextResponse.json(
        {
          error:
            "Give salaryMin/salaryMax (or stipendMin/stipendMax for internships). The level is set from the pay.",
        },
        { status: 400 },
      );
    }
    if (err instanceof Error && err.message === "CENTRES_REQUIRED") {
      return NextResponse.json(
        { error: "Level 3 jobs need at least one active centre in centreIds" },
        { status: 400 },
      );
    }
    throw err;
  }
}
