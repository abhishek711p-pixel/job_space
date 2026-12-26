"use client";

import { useEffect, useRef, useState } from "react";

const CHIP =
  "font-ocr shrink-0 rounded-lg px-2 py-1 text-[12px] font-bold whitespace-nowrap sm:px-2.5 sm:py-1.5 sm:text-[13px]";

/** How many chips fit whole in `room` px, leaving space for "+N" when some are left out. */
function fitCount(widths: number[], total: number, plus: number, gap: number, room: number) {
  for (let n = widths.length; n >= 0; n--) {
    const chips = widths.slice(0, n).reduce((sum, w) => sum + w, 0) + Math.max(0, n - 1) * gap;
    const rest = total - n;
    const need = chips + (rest > 0 ? (n > 0 ? gap : 0) + plus : 0);
    if (need <= room) return n;
  }
  return 0;
}

/**
 * The skills row on the passport card. Shows as many chips as fit whole on one line
 * (up to `max`) and counts the rest in "+N", so a chip is never cut at the edge.
 */
export default function SkillChips({
  skills,
  variant = "default",
  max,
  onMore,
  label,
}: {
  skills: string[];
  variant?: "default" | "assessed";
  max: number;
  /** Makes "+N" a button that opens every skill. */
  onMore?: () => void;
  label: string;
}) {
  const row = useRef<HTMLUListElement>(null);
  const measure = useRef<HTMLUListElement>(null);
  const candidates = skills.slice(0, max);
  const [count, setCount] = useState(candidates.length);
  const chipStyle =
    variant === "assessed"
      ? "bg-accent-soft text-accent border border-accent/30"
      : "bg-ink text-white";

  useEffect(() => {
    const el = row.current;
    const probe = measure.current;
    if (!el || !probe) return;
    const update = () => {
      const items = [...probe.children] as HTMLElement[];
      const widths = items.slice(0, -1).map((c) => c.getBoundingClientRect().width);
      const plus = items.at(-1)?.getBoundingClientRect().width ?? 0;
      const gap = parseFloat(getComputedStyle(probe).columnGap) || 0;
      setCount(fitCount(widths, skills.length, plus, gap, el.clientWidth));
    };
    // Runs once on mount and on every width change, before the browser paints.
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [skills.length, variant]);

  const shown = candidates.slice(0, count);
  const more = skills.length - shown.length;

  return (
    <>
      {/* Invisible copy at natural width, only to measure each chip. */}
      <ul
        ref={measure}
        aria-hidden
        className="pointer-events-none invisible absolute flex gap-1 whitespace-nowrap sm:gap-1.5"
      >
        {candidates.map((skill) => (
          <li key={skill} className={`${CHIP} ${variant === "assessed" ? "border" : ""}`}>
            {skill}
          </li>
        ))}
        <li className={`${CHIP} border`}>+{skills.length}</li>
      </ul>
      <ul
        ref={row}
        aria-label={label}
        className={`flex min-w-0 flex-1 flex-nowrap items-center gap-1 overflow-hidden sm:gap-1.5 ${variant === "assessed" ? "justify-start" : "justify-end"}`}
      >
        {shown.map((skill) => (
          <li key={skill} className={`${CHIP} ${chipStyle}`}>
            {skill}
          </li>
        ))}
        {more > 0 && (
          <li className="shrink-0">
            {onMore ? (
              <button
                type="button"
                onClick={onMore}
                aria-label={`See all ${skills.length} skills`}
                className={`${CHIP} border-line text-fg hover:bg-canvas hover:border-fg/40 block border transition-colors`}
              >
                +{more}
              </button>
            ) : (
              <span className={`${CHIP} border-line text-fg block border`}>+{more}</span>
            )}
          </li>
        )}
      </ul>
    </>
  );
}
