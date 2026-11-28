import { getSessionUser } from "@/lib/auth/session";
import { getAdmin } from "@/lib/admin/auth";
import { readPhoto } from "@/lib/services/photo";

/** A learner's own photo. Only they and admins can load it. */
export async function GET(_req: Request, { params }: { params: Promise<{ userId: string }> }) {
  const { userId } = await params;
  const [user, admin] = await Promise.all([getSessionUser(), getAdmin()]);
  if (user?.id !== userId && !admin) return new Response("Not found", { status: 404 });

  const photo = await readPhoto(userId);
  if (!photo) return new Response("Not found", { status: 404 });

  return new Response(new Uint8Array(photo.bytes), {
    headers: {
      "Content-Type": photo.mime,
      // The URL carries a version, so a new upload is a new address.
      "Cache-Control": "private, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'",
    },
  });
}
