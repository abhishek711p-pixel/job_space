"use client";

import Link from "@/components/ui/Link";
import ApplyLink from "@/components/jobs/ApplyLink";
import { Check } from "lucide-react";
import { APPLICATION_STATUS_LABELS } from "@/lib/applications/status";
import { useJobViewer } from "@/lib/jobs/use-job-viewer";

type Step = { title: string; detail: string };

/** The job page's steps, ticked off for the signed-in viewer and ending in Applied. */
export default function ApplyPath({
  jobId,
  steps,
  note,
  applyHref,
}: {
  jobId: string;
  steps: Step[];
  note: string;
  applyHref: string;
}) {
  const viewer = useJobViewer(jobId);
  const applied = viewer?.applied ?? null;
  const flags = [
    Boolean(viewer?.signedIn),
    Boolean(viewer?.profileDone),
    Boolean(viewer?.passportFits) || Boolean(applied),
    Boolean(applied),
    Boolean(applied),
  ];
  const done = steps.filter((_, i) => flags[i]).length;
  const current = flags.findIndex((f, i) => i < steps.length && !f);

  return (
    <section
      aria-labelledby="path"
      className="border-line bg-surface mt-10 rounded-2xl border p-5 lg:mt-0"
    >
      <h2 id="path" className="text-fg text-[22px] font-bold tracking-tight">
        Your path to this job
      </h2>
      <p className="text-subtle mt-1 text-[15px]">
        {applied ? "Applied" : `${done} of ${steps.length} done`}
      </p>
      <ol className="mt-5">
        {steps.map((step, i) => {
          const isDone = Boolean(flags[i]);
          const isLast = i === steps.length - 1;
          return (
            <li key={step.title} className="relative flex gap-4 pb-6 last:pb-0">
              {!isLast && (
                <span
                  aria-hidden
                  className={`absolute top-10 bottom-1 left-[19px] w-px ${
                    isDone ? "bg-success" : "bg-line"
                  }`}
                />
              )}
              <span
                className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-semibold ${
                  isDone
                    ? "bg-success text-white"
                    : i === current
                      ? "bg-accent text-white"
                      : "bg-canvas text-subtle border-line border"
                }`}
              >
                {isDone ? <Check size={18} aria-label="Done" /> : i + 1}
              </span>
              <div className="pt-1.5">
                <p className="text-fg text-[16px] font-semibold">{step.title}</p>
                <p className="text-subtle mt-0.5 text-[15px]">
                  {isLast && applied
                    ? `Status: ${APPLICATION_STATUS_LABELS[applied.status]}`
                    : step.detail}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
      {applied ? (
        <Link
          href="/applications"
          className="border-line text-fg hover:bg-canvas mt-6 flex h-12 items-center justify-center gap-2 rounded-xl border text-[16px] font-semibold transition-colors"
        >
          <Check size={18} className="text-success" aria-hidden />
          Applied · see status
        </Link>
      ) : (
        <ApplyLink
          href={applyHref}
          className="bg-accent shadow-accent mt-6 flex h-12 items-center justify-center rounded-xl text-[16px] font-semibold text-white transition hover:brightness-95"
        >
          {done > 0 ? "Continue" : "Start"}
        </ApplyLink>
      )}
      <p className="text-subtle mt-4 text-sm leading-relaxed">{note}</p>
    </section>
  );
}
