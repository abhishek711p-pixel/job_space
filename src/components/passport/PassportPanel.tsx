"use client";

import { useRef, useState } from "react";
import { X } from "lucide-react";
import PassportCard from "@/components/passport/PassportCard";
import type { CmsLevelConfig } from "@/lib/cms/types";
import type { PassportView } from "@/lib/passport/types";

type Props = {
  passport: PassportView;
  sample?: boolean;
  notIssued?: boolean;
  levels?: readonly CmsLevelConfig[];
};

/** The passport card. "+N" on skills or areas opens the full list in a popup. */
export default function PassportPanel({
  passport,
  sample = false,
  notIssued = false,
  levels,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [view, setView] = useState<"skills" | "areas">("skills");
  const open = (next: "skills" | "areas") => {
    setView(next);
    dialogRef.current?.showModal();
  };

  return (
    <>
      <PassportCard
        passport={passport}
        sample={sample}
        notIssued={notIssued}
        levels={levels}
        onMoreSkills={() => open("skills")}
        onMoreAreas={() => open("areas")}
      />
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
              {view === "skills"
                ? `${passport.skills.length} skills`
                : `${passport.areas.length} area scores`}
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

          {view === "skills" ? (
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
                The first four are the same for every passport. The rest come from the{" "}
                {passport.track} job.
              </p>
              <ul className="mt-4 space-y-3">
                {passport.areas.map((area) => (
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
