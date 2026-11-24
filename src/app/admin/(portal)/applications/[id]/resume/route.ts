import { NextResponse, connection } from "next/server";
import { getAdmin } from "@/lib/admin/auth";
import { resumeResponse } from "@/lib/resume/download";
import { applicationResumeFile, readResumeFile } from "@/lib/services/resume";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  await connection();
  if (!(await getAdmin())) return new NextResponse("Not found", { status: 404 });

  const { id } = await params;
  const ref = await applicationResumeFile(id);
  const file = ref ? await readResumeFile(ref.id) : null;
  if (!file) return new NextResponse("Not found", { status: 404 });
  return resumeResponse(file);
}
