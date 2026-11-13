import { NextResponse, connection } from "next/server";
import { getAdmin } from "@/lib/admin/auth";
import { applicationResume } from "@/lib/services/applications";
import { getPrivateFile } from "@/lib/storage";

/** Downloads the candidate's resume for one application. Admins only. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  await connection();
  if (!(await getAdmin())) return new NextResponse("Not found", { status: 404 });

  const { id } = await params;
  const row = await applicationResume(id);
  const profile = row?.user.profile;
  if (!profile?.resumeName) return new NextResponse("Not found", { status: 404 });

  let bytes: Uint8Array | null = null;
  if (profile.resumeKey) bytes = await getPrivateFile(profile.resumeKey);
  else if (profile.resumeData) bytes = new Uint8Array(profile.resumeData);
  if (!bytes) return new NextResponse("Not found", { status: 404 });

  // Already cleaned on upload; strip anything that could break the header anyway.
  const name = profile.resumeName.replace(/[^\w .()-]+/g, "").slice(0, 100) || "resume";
  return new NextResponse(Buffer.from(bytes), {
    headers: {
      "Content-Type": profile.resumeMime ?? "application/octet-stream",
      "Content-Disposition": `attachment; filename="${name.replace(/"/g, "")}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
