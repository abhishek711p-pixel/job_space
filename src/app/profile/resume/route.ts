import { NextResponse, connection, type NextRequest } from "next/server";
import { getSessionUser } from "@/lib/auth/session";
import { resumeResponse } from "@/lib/resume/download";
import { findOwnResume, readResumeFile } from "@/lib/services/resume";

export async function GET(req: NextRequest) {
  await connection();
  const user = await getSessionUser();
  if (!user) return new NextResponse("Not found", { status: 404 });

  const applicationId = req.nextUrl.searchParams.get("application") ?? undefined;
  const ref = await findOwnResume(user.id, applicationId);
  const file = ref ? await readResumeFile(ref.id) : null;
  if (!file) return new NextResponse("Not found", { status: 404 });

  return resumeResponse(file, { inline: req.nextUrl.searchParams.get("download") !== "1" });
}
