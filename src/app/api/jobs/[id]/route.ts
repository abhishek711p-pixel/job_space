import { NextResponse, type NextRequest } from "next/server";
import { revalidateTag } from "next/cache";
import { updateJobSchema } from "@/lib/validators/job";
import { getJobById, JOBS_CACHE_TAG, updateJob } from "@/lib/services/jobs";
import { isAdminRequest } from "@/lib/auth/admin";

type Context = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: Context) {
  const { id } = await params;
  const job = await getJobById(id, isAdminRequest(req));
  if (!job) return NextResponse.json({ error: "Job not found" }, { status: 404 });
  return NextResponse.json({ data: job });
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
    throw err;
  }
}
