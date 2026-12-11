"use client";

import Link from "@/components/ui/Link";
import { ArrowRight, Check, X } from "lucide-react";
import {
  APPLICATION_STATUS_HELP,
  APPLICATION_STATUS_LABELS,
  applicationJourney,
  type ApplicationStatusValue,
  type JourneyStep,
} from "@/lib/applications/status";
import { formatIstDate } from "@/lib/qualify/rules";

type Props = {
  applicationId: string;
  status: ApplicationStatusValue;
  appliedAt: string;
  note: string | null;
  events: { status: ApplicationStatusValue; at: string }[];
};

function Marker({ step, index }: { step: JourneyStep; index: number }) {
  const base = "relative z-10 grid h-10 w-10 shrink-0 place-items-center rounded-full";
  switch (step.state) {
    case "done":
    case "selected":
      return (
        <span className={`${base} bg-success text-white`}>
          <Check size={18} strokeWidth={2.5} aria-hidden />
        </span>
      );
    case "rejected":
      return (
        <span className={`${base} bg-danger text-white`}>
          <X size={18} strokeWidth={2.75} aria-hidden />
        </span>
      );
    case "current":
      return (
        <span className={`${base} bg-accent ring-accent/25 text-white ring-4`}>
          <span className="text-sm font-semibold">{index + 1}</span>
        </span>
      );
    case "todo":
      return (
        <span className={`${base} bg-canvas text-subtle border-line border text-sm font-semibold`}>
          {index + 1}
        </span>
      );
  }
}

/**
 * After applying, the job page shows where the application stands: Applied, In review,
 * Shortlisted, Interview and Selected, or a red Not selected where the journey stopped.
 * Each status is set by an admin, and every step shows the day it was reached.
 */
export default function ApplicationJourney({
  applicationId,
  status,
  appliedAt,
  note,
  events,
}: Props) {
  const steps = applicationJourney(status, events, appliedAt);
  const rejected = status === "NOT_SELECTED";
  const selected = status === "SELECTED";

  return (
    <section
      aria-labelledby="journey"
      className="border-line bg-surface mt-10 rounded-2xl border p-5 lg:mt-0"
    >
      <h2 id="journey" className="text-fg text-[22px] font-bold tracking-tight">
        Your application
      </h2>
      <p
        className={`mt-1 text-[15px] font-semibold ${
          rejected ? "text-danger" : selected ? "text-success" : "text-subtle"
        }`}
      >
        {APPLICATION_STATUS_LABELS[status]}
      </p>

      <ol className="mt-5">
        {steps.map((step, i) => {
          const isLast = i === steps.length - 1;
          const reached = step.state !== "todo";
          const isNow =
            step.state === "current" || step.state === "selected" || step.state === "rejected";
          return (
            <li
              key={step.status}
              className="relative flex gap-4 pb-6 last:pb-0"
              aria-current={isNow ? "step" : undefined}
            >
              {!isLast && (
                <span
                  aria-hidden
                  className={`absolute top-10 bottom-1 left-[19px] w-px ${
                    step.state === "done" ? "bg-success" : "bg-line"
                  }`}
                />
              )}
              <Marker step={step} index={i} />
              <div className="min-w-0 pt-1.5">
                <p
                  className={`text-[16px] font-semibold ${
                    step.state === "rejected"
                      ? "text-danger"
                      : step.state === "selected"
                        ? "text-success"
                        : reached
                          ? "text-fg"
                          : "text-subtle"
                  }`}
                >
                  {step.state === "rejected" ? "You were not selected" : step.label}
                </p>
                {isNow && (
                  <p className="text-subtle mt-0.5 text-[15px] leading-snug">
                    {APPLICATION_STATUS_HELP[step.status]}
                  </p>
                )}
                {reached && step.at && (
                  <p className="text-subtle mt-0.5 text-sm">{formatIstDate(new Date(step.at))}</p>
                )}
                {isNow && note && (
                  <p className="border-line bg-canvas text-fg mt-2 rounded-xl border px-3 py-2 text-[14px] leading-snug [overflow-wrap:anywhere]">
                    <span className="text-subtle block text-xs font-semibold">
                      Note from the company
                    </span>
                    {note}
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ol>

      {rejected && (
        <Link
          href={`/applications/${applicationId}`}
          className="bg-fg text-canvas mt-6 flex h-12 items-center justify-center gap-2 rounded-xl text-[16px] font-semibold transition-opacity hover:opacity-90"
        >
          What to work on next
          <ArrowRight size={17} aria-hidden />
        </Link>
      )}
      <Link
        href="/applications"
        className={`border-line text-fg hover:bg-canvas flex h-12 ${rejected ? "mt-3" : "mt-6"} items-center justify-center gap-2 rounded-xl border text-[16px] font-semibold transition-colors`}
      >
        See all your applications
        <ArrowRight size={17} aria-hidden />
      </Link>
    </section>
  );
}
