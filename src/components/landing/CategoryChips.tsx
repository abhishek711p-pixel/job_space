"use client";

import { useEffect, useRef, useState } from "react";
import Link from "@/components/ui/Link";
import { CATEGORY_ICONS, FALLBACK_ICON } from "@/lib/icons";

export type Chip = { label: string; href: string; icon: string };

/** How wide the fade is where more chips sit past an edge. */
const FADE_PX = 36;

/**
 * Quick filters on phones. The row scrolls sideways and stops on a whole chip; an edge
 * that hides more chips fades out instead of slicing a chip in half.
 */
export default function CategoryChips({ chips }: { chips: Chip[] }) {
  const row = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });

  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const update = () => {
      const left = el.scrollLeft > 1;
      const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 1;
      setEdges((e) => (e.left === left && e.right === right ? e : { left, right }));
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  if (chips.length === 0) return null;

  // Fully clear across the page margin, then fading in, so no sliver of a chip shows.
  const l = edges.left ? FADE_PX : 0;
  const r = edges.right ? FADE_PX : 0;
  const mask = `linear-gradient(to right, transparent ${l ? 12 : 0}px, #000 ${l}px, #000 calc(100% - ${r}px), transparent calc(100% - ${r ? 12 : 0}px))`;

  return (
    <nav aria-label="Quick filters" className="-mx-4 mt-5 md:hidden">
      <ul
        ref={row}
        style={{ maskImage: mask, WebkitMaskImage: mask }}
        className="flex snap-x snap-mandatory scroll-px-4 [scrollbar-width:none] gap-2 overflow-x-auto px-4 py-0.5 [&::-webkit-scrollbar]:hidden"
      >
        {chips.map(({ label, href, icon }) => {
          const Icon = CATEGORY_ICONS[icon] ?? FALLBACK_ICON;
          return (
            <li key={href} className="shrink-0 snap-start">
              <Link
                href={href}
                className="border-line bg-surface text-fg active:bg-accent-soft flex items-center gap-2 rounded-full border px-4 py-2.5 text-[15px] font-medium transition-colors"
              >
                <Icon size={16} className="text-subtle" aria-hidden />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
