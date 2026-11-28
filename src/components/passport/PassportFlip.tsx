"use client";

import { useRef, useState } from "react";
import { Layers, X } from "lucide-react";
import PassportCard, { PassportStamps } from "@/components/passport/PassportCard";
import { CARD_SKILLS, type PassportView } from "@/lib/passport/types";

type Props = {
  passport: PassportView;
  sample?: boolean;
  notIssued?: boolean;
  /** Hide the hint and skills button, for small previews. */
  bare?: boolean;
};

/**
 * The passport with two sides. On a mouse it turns to the level stamps while hovered
 * and turns back on leave. On touch, a tap turns it; keyboard users press Enter.
 */
export default function PassportFlip({ passport, sample = false, notIssued = false, bare }: Props) {
  const [flipped, setFlipped] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const extra = passport.skills.length - CARD_SKILLS;

  return (
    <div>
      <div className="group/pp relative perspective-[1600px]">
        <div
          aria-hidden
          className="bg-accent/80 absolute inset-x-2 top-6 -bottom-3 translate-x-1.5 rotate-[1.2deg] rounded-[26px]"
        />
        <div
          role="button"
          tabIndex={0}
          aria-pressed={flipped}
          aria-label={flipped ? "Show the passport front" : "Show the level stamps"}
          onPointerUp={(e) => {
            // A mouse already turns the card on hover; a tap or pen turns it here.
            if (e.pointerType !== "mouse") setFlipped((f) => !f);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setFlipped((f) => !f);
            }
          }}
          className={`focus-visible:ring-accent relative grid grid-cols-[minmax(0,1fr)] cursor-pointer rounded-[26px] transition-transform duration-700 ease-[cubic-bezier(0.2,0.7,0.2,1)] transform-3d focus:outline-none focus-visible:ring-[3px] motion-reduce:transition-none ${
            flipped ? "rotate-y-180" : "[@media(hover:hover)]:group-hover/pp:rotate-y-180"
          }`}
        >
          <div className="min-w-0 [grid-area:1/1] backface-hidden">
            <PassportCard passport={passport} sample={sample} notIssued={notIssued} />
          </div>
          <div className="min-w-0 rotate-y-180 [grid-area:1/1] backface-hidden">
            <PassportStamps stamps={passport.stamps} name={passport.name} sample={sample} />
          </div>
        </div>
      </div>

      {!bare && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <p className="text-subtle flex items-center gap-2 text-[14px]">
            <Layers size={15} aria-hidden />
            <span className="[@media(hover:hover)]:hidden">Tap the passport for level stamps</span>
            <span className="hidden [@media(hover:hover)]:inline">
              Hover the passport for level stamps
            </span>
          </p>
          {extra > 0 && (
            <button
              type="button"
              onClick={() => dialogRef.current?.showModal()}
              className="text-accent text-[14px] font-semibold underline underline-offset-4"
            >
              See all {passport.skills.length} skills
            </button>
          )}
        </div>
      )}

      {extra > 0 && (
        <dialog
          ref={dialogRef}
          aria-labelledby="skills-title"
          onClick={(e) => {
            if (e.target === dialogRef.current) dialogRef.current?.close();
          }}
          className="bg-surface text-fg border-line m-auto w-[min(100%-2rem,26rem)] max-w-none rounded-3xl border p-0 shadow-xl backdrop:bg-black/50"
        >
          <div className="p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 id="skills-title" className="text-[18px] font-bold">
                Skills on this passport
              </h2>
              <button
                type="button"
                onClick={() => dialogRef.current?.close()}
                aria-label="Close"
                className="text-subtle hover:bg-canvas hover:text-fg grid h-9 w-9 place-items-center rounded-full"
              >
                <X size={20} aria-hidden />
              </button>
            </div>
            <p className="text-subtle mt-1 text-[14px]">
              Proved in the round, so employers can trust them.
            </p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {passport.skills.map((skill) => (
                <li
                  key={skill}
                  className="bg-ink font-ocr rounded-lg px-3 py-2 text-[14px] font-bold text-white"
                >
                  {skill}
                </li>
              ))}
            </ul>
          </div>
        </dialog>
      )}
    </div>
  );
}
