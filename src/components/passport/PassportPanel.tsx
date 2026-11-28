"use client";

import { useRef } from "react";
import { X } from "lucide-react";
import PassportCard from "@/components/passport/PassportCard";
import type { PassportView } from "@/lib/passport/types";

type Props = {
  passport: PassportView;
  sample?: boolean;
  notIssued?: boolean;
};

/** The passport card. Its "+N" skills chip opens every skill in a popup. */
export default function PassportPanel({ passport, sample = false, notIssued = false }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  return (
    <>
      <PassportCard
        passport={passport}
        sample={sample}
        notIssued={notIssued}
        onMoreSkills={() => dialogRef.current?.showModal()}
      />
      <dialog
        ref={dialogRef}
        aria-labelledby="skills-title"
        onClick={(e) => {
          if (e.target === dialogRef.current) dialogRef.current?.close();
        }}
        className="bg-surface text-fg border-line m-auto w-[min(100%-2rem,28rem)] max-w-none rounded-3xl border p-0 shadow-xl backdrop:bg-black/50"
      >
        <div className="p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 id="skills-title" className="text-[18px] font-bold">
              {passport.skills.length} skills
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
        </div>
      </dialog>
    </>
  );
}
