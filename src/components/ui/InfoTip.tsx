"use client";

import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Info } from "lucide-react";
import Link from "@/components/ui/Link";
import { getFieldInfo, type FieldInfoContext, type FieldInfoKey } from "@/lib/jobs/field-info";

type Props = {
  field: FieldInfoKey;
  context?: FieldInfoContext;
  className?: string;
};

const EDGE = 8;
const noopSubscribe = () => () => {};
const GAP = 8;

/**
 * A small (i) button that opens a short explanation of a job field.
 * The panel uses the browser's popover layer, so cards with overflow-hidden
 * never clip it; clicking outside, pressing Esc or clicking the icon again closes it.
 */
export default function InfoTip({ field, context, className = "" }: Props) {
  const info = getFieldInfo(field, context);
  const panelId = `info-${useId().replace(/:/g, "")}`;
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [placed, setPlaced] = useState(false);
  // The panel is portalled to <body> so its text never sits inside the label
  // (a <dt>, a <span> in a card) and no parent's overflow or link can affect it.
  const mounted = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );

  const place = useCallback(() => {
    const button = buttonRef.current;
    const panel = panelRef.current;
    if (!button || !panel) return;
    const r = button.getBoundingClientRect();
    const w = panel.offsetWidth;
    const h = panel.offsetHeight;
    const left = Math.min(
      Math.max(EDGE, r.left + r.width / 2 - w / 2),
      window.innerWidth - w - EDGE,
    );
    const roomBelow = window.innerHeight - r.bottom - GAP - EDGE;
    const roomAbove = r.top - GAP - EDGE;
    const top =
      roomBelow >= h || roomBelow >= roomAbove ? r.bottom + GAP : Math.max(EDGE, r.top - GAP - h);
    panel.style.left = `${left}px`;
    panel.style.top = `${top}px`;
    setPlaced(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open, place]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        popoverTarget={panelId}
        aria-label={info.title}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={(e) => e.stopPropagation()}
        className={`text-subtle hover:text-fg focus-visible:ring-accent/40 relative z-10 -my-1 inline-grid h-6 w-6 shrink-0 place-items-center rounded-full align-middle transition-colors focus-visible:ring-2 focus-visible:outline-none ${className}`}
      >
        <Info size={15} strokeWidth={2} aria-hidden />
      </button>
      {mounted &&
        createPortal(
          <div
            ref={panelRef}
            id={panelId}
            popover="auto"
            role="dialog"
            aria-label={info.title}
            onToggle={(e) => {
              const isOpen = e.newState === "open";
              setOpen(isOpen);
              if (!isOpen) setPlaced(false);
            }}
            onClick={(e) => e.stopPropagation()}
            className={`border-line bg-surface text-fg fixed inset-auto m-0 w-[min(20rem,calc(100vw-16px))] rounded-xl border p-4 text-left text-[14px] leading-relaxed font-normal shadow-lg transition-opacity ${
              placed ? "opacity-100" : "opacity-0"
            }`}
          >
            <p className="text-[15px] font-semibold">{info.title}</p>
            {info.paragraphs.map((text) => (
              <p key={text} className="text-subtle mt-2">
                {text}
              </p>
            ))}
            {info.link && (
              <Link
                href={info.link.href}
                className="text-accent mt-3 inline-block font-semibold underline-offset-4 hover:underline"
              >
                {info.link.label}
              </Link>
            )}
          </div>,
          document.body,
        )}
    </>
  );
}
