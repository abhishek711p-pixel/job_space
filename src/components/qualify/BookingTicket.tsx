import { Building2, Clock3, Home, MapPin } from "lucide-react";
import type { Centre } from "@/lib/qualify/centres";
import type { Booking } from "@/lib/services/qualify";
import type { CmsLevelConfig, CmsRulesConfig } from "@/lib/cms/types";
import { formatIstDay, formatIstTime, roundFormatFor } from "@/lib/qualify/rules";

export default function BookingTicket({
  booking,
  centre,
  stamp,
  rules,
  levels,
}: {
  booking: Booking;
  centre: Centre | null;
  stamp: "BOOKED" | "TAKEN";
  rules?: CmsRulesConfig;
  levels?: readonly CmsLevelConfig[];
}) {
  const format = roundFormatFor(rules, levels)[booking.mode];
  const Icon = booking.mode === "CENTRE" ? Building2 : Home;
  return (
    <section
      aria-label="Booking pass"
      className="border-line bg-surface relative mt-6 overflow-hidden rounded-3xl border"
    >
      <div className="p-5">
        <p className="text-subtle flex items-center gap-2 text-sm font-semibold">
          <Icon size={15} aria-hidden />
          Qualification round {format.title}
        </p>
        <p className="text-fg mt-3 text-[26px] leading-tight font-bold">
          {formatIstDay(booking.slotAt)}
        </p>
        <p className="text-fg flex items-center gap-2 text-[18px] font-semibold">
          <Clock3 size={17} aria-hidden />
          {formatIstTime(booking.slotAt)} IST {booking.durationMin} min
        </p>
        {centre ? (
          <p className="text-subtle mt-3 flex items-start gap-2 text-[15px] leading-snug">
            <MapPin size={16} className="mt-0.5 shrink-0" aria-hidden />
            <span>
              <span className="text-fg block font-semibold">{centre.name}</span>
              {centre.address}
            </span>
          </p>
        ) : (
          <p className="text-subtle mt-3 text-[15px]">
            From home, on a laptop or desktop with a webcam
          </p>
        )}
        <p className="text-subtle mt-3 text-sm">
          {booking.requestedSkills.length ? `Skill assessment: ${booking.requestedSkills.join(", ")}` : `${booking.questions} questions ${format.areas} areas Level ${booking.targetLevel} round`}
        </p>
      </div>

      <div className="relative" aria-hidden>
        <span className="bg-canvas border-line absolute top-1/2 -left-3 h-6 w-6 -translate-y-1/2 rounded-full border" />
        <span className="bg-canvas border-line absolute top-1/2 -right-3 h-6 w-6 -translate-y-1/2 rounded-full border" />
        <div className="border-line mx-5 border-t-2 border-dashed" />
      </div>

      <div className="flex items-end justify-between gap-4 p-5">
        <div>
          <p className="text-subtle text-[13px] font-semibold tracking-wide uppercase">
            Booking pass ID
          </p>
          <p className="text-fg mt-1 font-mono text-[22px] font-bold tracking-wider">
            {booking.passCode}
          </p>
        </div>
        <span
          className={`-rotate-12 rounded-lg border-[2.5px] px-2.5 py-1 text-[15px] font-black tracking-[0.18em] ${
            stamp === "BOOKED" ? "border-success text-success" : "border-accent text-accent"
          }`}
        >
          {stamp}
        </span>
      </div>
    </section>
  );
}
