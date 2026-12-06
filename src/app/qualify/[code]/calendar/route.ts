import { getSessionUser } from "@/lib/auth/session";
import { appOrigin } from "@/lib/app-url";
import { buildIcs } from "@/lib/qualify/ics";
import { roundEvent, roundUid } from "@/lib/qualify/invite";
import { getBookingByCode } from "@/lib/services/qualify";
import { getPublishedCmsConfig } from "@/lib/services/cms";

export async function GET(_req: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const user = await getSessionUser();
  if (!user) return new Response("Sign in to download this.", { status: 401 });

  const [booking, cms] = await Promise.all([
    getBookingByCode(user.id, code),
    getPublishedCmsConfig(),
  ]);
  if (!booking || booking.status !== "BOOKED") return new Response("Not found", { status: 404 });

  const link = `${await appOrigin()}/qualify/${booking.passCode}/start`;
  const event = roundEvent(booking, link, cms);

  const ics = buildIcs({ uid: roundUid(booking), ...event });

  return new Response(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="qualification-round-${booking.passCode}.ics"`,
      "Cache-Control": "private, no-store",
    },
  });
}
