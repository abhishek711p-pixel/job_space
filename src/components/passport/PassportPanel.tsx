"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import PassportCard, { passportDisplayAreas } from "@/components/passport/PassportCard";
import type { CmsLevelConfig } from "@/lib/cms/types";
import type { PassportView } from "@/lib/passport/types";

type Props = {
  passport: PassportView;
  sample?: boolean;
  notIssued?: boolean;
  levels?: readonly CmsLevelConfig[];
  /** On phones, shrink the card just enough that the whole passport is on one screen. */
  fitScreen?: boolean;
  /** From tablet up, fill the height of the column it sits in. */
  stretch?: boolean;
};

/**
 * Scales the passport down on short phone screens so it fits between its top and the
 * bottom navigation without scrolling. Never enlarges it, and does nothing from tablet up.
 */
function useFitToScreen(ref: React.RefObject<HTMLDivElement | null>, enabled: boolean) {
  useEffect(() => {
    const el = ref.current;
    if (!enabled || !el) return;
    const fit = () => {
      el.style.zoom = "";
      if (window.innerWidth >= 768) return;
      const top = el.getBoundingClientRect().top + window.scrollY;
      const nav = document.querySelector<HTMLElement>("[data-bottom-nav]");
      const below = (nav?.offsetHeight ?? 0) + 12;
      const room = window.innerHeight - top - below;
      // Never below 90%: a slightly taller card reads better than a tiny one.
      const scale = Math.min(1, Math.max(0.9, room / el.offsetHeight));
      if (scale < 1) el.style.zoom = String(Math.floor(scale * 100) / 100);
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [ref, enabled]);
}

/** The passport card. "+N" on skills or areas opens the full list in a popup. */
export default function PassportPanel({
  passport,
  sample = false,
  notIssued = false,
  levels,
  fitScreen = false,
  stretch = false,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const fitRef = useRef<HTMLDivElement>(null);
  useFitToScreen(fitRef, fitScreen);
  const [view, setView] = useState<"assessed" | "skills" | "areas">("skills");
  const open = (next: "assessed" | "skills" | "areas") => {
    setView(next);
    dialogRef.current?.showModal();
  };
  const assessedSkills = passport.assessedSkills ?? [];
  const areas = passportDisplayAreas(passport.areas);

  return (
    <>
      <div ref={fitRef} className={stretch ? "md:h-full" : undefined}>
        <PassportCard
          passport={passport}
          sample={sample}
          notIssued={notIssued}
          levels={levels}
          onMoreAssessed={() => open("assessed")}
          onMoreSkills={() => open("skills")}
          onMoreAreas={() => open("areas")}
          stretch={stretch}
        />
      </div>
      <dialog
        ref={dialogRef}
        aria-labelledby="passport-more-title"
        onClick={(e) => {
          if (e.target === dialogRef.current) dialogRef.current?.close();
        }}
        className="bg-surface text-fg border-line m-auto w-[min(100%-2rem,28rem)] max-w-none rounded-3xl border p-0 shadow-xl backdrop:bg-black/50"
      >
        <div className="p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 id="passport-more-title" className="text-[18px] font-bold">
              {view === "assessed"
                ? `${assessedSkills.length} assessed skills`
                : view === "skills"
                  ? `${passport.skills.length} skills`
                  : `${areas.length} area scores`}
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

          {view === "assessed" ? (
            <>
              <p className="text-subtle mt-1 text-[14px]">
                Domain and topics covered in the qualification round.
              </p>
              <ul className="mt-4 flex flex-wrap gap-2">
                {assessedSkills.map((skill) => (
                  <li
                    key={skill}
                    className="bg-accent-soft text-accent border-accent/30 font-ocr rounded-lg border px-3 py-2 text-[14px] font-bold"
                  >
                    {skill}
                  </li>
                ))}
              </ul>
            </>
          ) : view === "skills" ? (
            <>
              <p className="text-subtle mt-1 text-[14px]">
                From {passport.name}&apos;s resume and profile.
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
            </>
          ) : (
            <>
              <p className="text-subtle mt-1 text-[14px]">
                One score for each section of the round.
              </p>
              <ul className="mt-4 space-y-3">
                {areas.map((area) => (
                  <li key={area.label}>
                    <div className="flex items-baseline justify-between gap-3 text-[15px]">
                      <span>{area.label}</span>
                      <span className="font-ocr font-bold tabular-nums">
                        {notIssued ? "–" : area.score}
                      </span>
                    </div>
                    <div className="bg-line mt-1.5 h-1.5 rounded-full" aria-hidden>
                      <div
                        className="bg-fg h-full rounded-full"
                        style={{ width: `${notIssued ? 0 : area.score}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </dialog>
    </>
  );
}
