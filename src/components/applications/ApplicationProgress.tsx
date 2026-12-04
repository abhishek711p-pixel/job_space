import {
  APPLICATION_STATUS_LABELS,
  applicationProgress,
  type ApplicationStatusValue,
  type ProgressStep,
} from "@/lib/applications/status";

const STEP_CLASS: Record<ProgressStep, string> = {
  done: "bg-fg",
  current: "bg-accent",
  todo: "bg-line",
  good: "bg-success",
  bad: "bg-danger",
};

/** Status label over a three-step bar: sent, reviewed, decision. */
export default function ApplicationProgress({
  status,
  className = "",
}: {
  status: ApplicationStatusValue;
  className?: string;
}) {
  return (
    <div className={className}>
      <p className="text-fg text-[14px] font-medium">{APPLICATION_STATUS_LABELS[status]}</p>
      <div className="mt-2 grid grid-cols-3 gap-1" aria-hidden>
        {applicationProgress(status).map((step, i) => (
          <span key={i} className={`h-[3px] rounded-full ${STEP_CLASS[step]}`} />
        ))}
      </div>
    </div>
  );
}
