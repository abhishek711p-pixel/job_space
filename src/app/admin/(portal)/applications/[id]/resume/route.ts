import { NextResponse, connection } from "next/server";
import { getAdmin } from "@/lib/admin/auth";
import { resumeResponse } from "@/lib/resume/download";
import { applicationResumeFile, readResumeFile } from "@/lib/services/resume";

/**
 * Downloads the resume sent with one application: the file as it was when the
 * learner applied, even if they have replaced their resume since. Admins only.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  await connection();
  if (!(await getAdmin())) return new NextResponse("Not found", { status: 404 });

  const { id } = await params;
  const ref = await applicationResumeFile(id);
  const file = ref ? await readResumeFile(ref.id) : null;
  if (!file) return new NextResponse("Not found", { status: 404 });
  return resumeResponse(file);
}
