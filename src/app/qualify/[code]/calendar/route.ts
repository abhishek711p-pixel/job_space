import { getSessionUser } from "@/lib/auth/session";
import { appOrigin } from "@/lib/app-url";
import { findCentre } from "@/lib/qualify/centres";
import { buildIcs } from "@/lib/qualify/ics";
import { ROUND_FORMAT } from "@/lib/qualify/rules";
import { getBookingByCode } from "@/lib/services/qualify";

/** Calendar file for a booking. Only the person who booked can download it. */
export async function GET(_req: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const user = await getSessionUser();
  if (!user) return new Response("Sign in to download this.", { status: 401 });

  const booking = await getBookingByCode(user.id, code);
  if (!booking || booking.status !== "BOOKED") return new Response("Not found", { status: 404 });

  const centre = findCentre(booking.centreId);
  const link = `${await appOrigin()}/qualify/${booking.passCode}/start`;
  const ics = buildIcs({
    uid: `${booking.id}@jobspace.pwskills`,
    start: booking.slotAt,
    minutes: booking.durationMin,
    title: "PW Qualification round",
    location: centre ? `${centre.name}, ${centre.address}` : "Online (laptop or desktop)",
    description: [
      `${ROUND_FORMAT[booking.mode].title}. ${booking.questions} questions, ${booking.durationMin} min.`,
      `Booking pass: ${booking.passCode}`,
      centre ? "Bring a government photo ID. Arrive 20 minutes early." : `Test link: ${link}`,
    ].join("\n"),
  });

  return new Response(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="qualification-round-${booking.passCode}.ics"`,
      "Cache-Control": "private, no-store",
    },
  });
}
