"use client";

import { useId, useState } from "react";
import { Plus } from "lucide-react";

type Item = { q: string; a: string };

const canHover = () => typeof window !== "undefined" && window.matchMedia("(hover: hover)").matches;

/**
 * On a computer the answer opens while the pointer is on the question and closes
 * when it leaves. On a phone, or with the keyboard, a tap or Enter opens it.
 */
export default function FaqList({ items }: { items: Item[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const baseId = useId();

  return (
    <ul className="border-line mt-5 border-t lg:mt-0">
      {items.map(({ q, a }, i) => {
        const isOpen = open === i;
        const panelId = `${baseId}-faq-${i}`;
        return (
          <li
            key={q}
            className="border-line border-b"
            onMouseEnter={() => canHover() && setOpen(i)}
            onMouseLeave={() => canHover() && setOpen((cur) => (cur === i ? null : cur))}
          >
            <h3>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpen(isOpen ? null : i)}
                className={`flex w-full items-center justify-between gap-4 py-4 text-left text-[17px] font-semibold transition-colors ${
                  isOpen ? "text-accent" : "text-fg hover:text-accent"
                }`}
              >
                {q}
                <Plus
                  size={20}
                  aria-hidden
                  className={`shrink-0 transition-transform duration-200 ${
                    isOpen ? "text-accent rotate-45" : "text-subtle"
                  }`}
                />
              </button>
            </h3>
            <div
              id={panelId}
              role="region"
              aria-label={q}
              className={`grid transition-[grid-template-rows] duration-200 ease-out ${
                isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
              }`}
            >
              <div className="overflow-hidden">
                <p className="text-subtle pb-5 text-[15px] leading-relaxed">{a}</p>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
