import Link from "next/link";
import { BadgeCheck, ClipboardCheck, Search } from "lucide-react";

const steps = [
  { icon: Search, title: "Find a job", text: "Salary and the round shown upfront" },
  { icon: ClipboardCheck, title: "Take the Qualification round", text: "Your score sets Level 1, 2 or 3" },
  { icon: BadgeCheck, title: "Apply with your PW JOB Passport", text: "See each result here" },
];

export default function HowItWorksMobile() {
  return (
    <section aria-labelledby="how-heading" className="mt-10 px-4 md:hidden">
      <h2 id="how-heading" className="text-[22px] font-bold tracking-tight text-fg">
        How Job Space works
      </h2>

      <ol className="mt-4 divide-y divide-line rounded-2xl border border-line bg-surface px-4">
        {steps.map(({ icon: Icon, title, text }) => (
          <li key={title} className="flex items-center gap-4 py-4">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">
              <Icon size={20} aria-hidden />
            </span>
            <div>
              <p className="text-[17px] font-semibold text-fg">{title}</p>
              <p className="mt-0.5 text-[15px] text-subtle">{text}</p>
            </div>
          </li>
        ))}
      </ol>

      <Link
        href="/passport"
        className="mt-3 block rounded-2xl border border-line bg-surface py-3.5 text-center text-[16px] font-semibold text-fg transition-colors active:bg-canvas"
      >
        See what a passport looks like
      </Link>
    </section>
  );
}