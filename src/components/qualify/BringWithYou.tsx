import { IdCard, Ticket, Timer } from "lucide-react";

const BRING = [
  { icon: IdCard, text: "A government photo ID: Aadhaar, PAN, passport or driving licence" },
  { icon: Ticket, text: "Your booking pass, on your phone or printed" },
  { icon: Timer, text: "Arrive 20 minutes early. Late entry isn't allowed." },
];

/** What to carry to a centre round. Shown while booking and on the booking pass. */
export default function BringWithYou({ className = "mt-8" }: { className?: string }) {
  return (
    <section className={className} aria-labelledby="bring-heading">
      <h2 id="bring-heading" className="text-fg text-[19px] font-bold">
        Bring with you
      </h2>
      <ul className="border-line bg-surface mt-3 divide-y rounded-2xl border">
        {BRING.map(({ icon: Icon, text }) => (
          <li key={text} className="border-line flex items-start gap-3 px-4 py-3.5">
            <Icon size={18} className="text-fg mt-0.5 shrink-0" aria-hidden />
            <span className="text-fg text-[15px] leading-relaxed">{text}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
