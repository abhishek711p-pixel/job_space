"use client";

import { ShieldCheck } from "lucide-react";
import { useEffect, useRef, useState } from "react";

const CHIP =
  "font-ocr shrink-0 rounded-lg px-2 py-1 text-[12px] font-bold whitespace-nowrap sm:px-2.5 sm:py-1.5 sm:text-[13px]";

export function VerifiedSkill({ skill }: { skill: string }) {
  return (
    <li className={`${CHIP} bg-success-soft text-success border-success/30 flex items-center gap-1 border`}>
      <ShieldCheck size={16} className="shrink-0 fill-green-700 text-white dark:fill-green-600" aria-hidden />
      {skill}
    </li>
  );
}

/** Prefer earlier skills, skipping a wide chip when a later one fits. */
function fitSkills(widths: number[], total: number, max: number, plus: number, gap: number, room: number) {
  const visible: number[] = [];
  let used = 0;
  for (const [index, width] of widths.entries()) {
    if (visible.length === max) break;
    const next = used + (visible.length ? gap : 0) + width;
    const overflow = visible.length + 1 < total ? gap + plus : 0;
    if (next + overflow <= room) {
      visible.push(index);
      used = next;
    }
  }
  return visible;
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
  const [visible, setVisible] = useState<number[]>(() => skills.slice(0, max).map((_, index) => index));
  const skillKey = JSON.stringify(skills);
  // Measure the same chip, including the shield, that will appear on the card.
  const renderChip = (skill: string) =>
    variant === "assessed" ? (
      <VerifiedSkill key={skill} skill={skill} />
    ) : (
      <li key={skill} className={`${CHIP} bg-ink text-white`}>{skill}</li>
    );

  useEffect(() => {
    const el = row.current;
    const probe = measure.current;
    if (!el || !probe) return;
    const update = () => {
      const items = [...probe.children] as HTMLElement[];
      const widths = items.slice(0, -1).map((c) => c.getBoundingClientRect().width);
      const plus = items.at(-1)?.getBoundingClientRect().width ?? 0;
      const gap = parseFloat(getComputedStyle(probe).columnGap) || 0;
      setVisible(fitSkills(widths, items.length - 1, max, plus, gap, el.clientWidth));
    };
    // Runs once on mount and on every width change, before the browser paints.
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [skillKey, max, variant]);

  const shown = visible.map((index) => skills[index]).filter((skill) => skill !== undefined);
  const more = skills.length - shown.length;

  return (
    <>
      {/* Invisible copy at natural width, only to measure each chip. */}
      <ul
        ref={measure}
        aria-hidden
        className="pointer-events-none invisible absolute flex gap-1 whitespace-nowrap sm:gap-1.5"
      >
        {skills.map(renderChip)}
        <li className={`${CHIP} border`}>+{skills.length}</li>
      </ul>
      <ul
        ref={row}
        aria-label={label}
        className={`flex min-w-0 flex-1 flex-nowrap items-center gap-1 overflow-hidden sm:gap-1.5 ${variant === "assessed" ? "justify-start" : "justify-end"}`}
      >
        {shown.map(renderChip)}
        {more > 0 && (
          <li className="shrink-0">
            {onMore ? (
              <button
                type="button"
                onClick={onMore}
                aria-label={`See all ${skills.length} ${label.toLowerCase()}`}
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
