import { ArrowUpRight, GraduationCap } from "lucide-react";

/** Upsell for the prep course. Opens PW Skills in a new tab. */
export default function PrepCourseCard() {
  return (
    <a
      href="https://pwskills.com"
      target="_blank"
      rel="noopener noreferrer"
      className="border-line bg-surface hover:bg-canvas mt-6 flex items-center gap-4 rounded-2xl border p-4 transition-colors"
    >
      <span className="bg-accent-soft text-accent grid h-12 w-12 shrink-0 place-items-center rounded-xl">
        <GraduationCap size={22} aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="text-subtle block text-[13px] font-semibold tracking-wide uppercase">
          PW Skills course
        </span>
        <span className="text-fg block text-[16px] font-semibold">HUNTER Prep</span>
        <span className="text-subtle block text-sm leading-snug">
          Practice rounds and area-wise drills for the Qualification round.
        </span>
      </span>
      <ArrowUpRight size={18} className="text-subtle shrink-0" aria-hidden />
    </a>
  );
}
