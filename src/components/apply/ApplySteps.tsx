import { Check } from "lucide-react";

const LABELS = ["Sign in", "Profile", "Qualify", "Apply"] as const;

function stepHref(step: number, jobId?: string): string | null {
  if (!jobId || step === 1) return null;
  if (step === 2) return `/jobs/${jobId}/apply/profile`;
  if (step === 3) return `/jobs/${jobId}/apply/ready`;
  if (step === 4) return `/jobs/${jobId}/apply?step=apply`;
  return null;
}

export default function ApplySteps({
  current,
  jobId,
}: {
  current: 1 | 2 | 3 | 4;
  jobId?: string;
}) {
  return (
    <ol
      aria-label={`Step ${current} of ${LABELS.length}: ${LABELS[current - 1]}`}
      className="flex items-center gap-2"
    >
      {LABELS.map((label, index) => {
        const step = index + 1;
        const done = step < current;
        const active = step === current;
        const href = stepHref(step, jobId);
        const content = active ? (
          <span
            aria-current="step"
            className="border-line bg-surface flex items-center gap-2 rounded-full border py-1 pr-3.5 pl-1 shadow-[0_1px_2px_rgb(0_0_0/0.04)]"
          >
            <span className="bg-accent grid h-6 w-6 place-items-center rounded-full text-xs font-semibold text-white">
              {step}
            </span>
            <span className="text-fg text-[15px] font-medium whitespace-nowrap">{label}</span>
          </span>
        ) : done ? (
          <span className="flex items-center gap-2">
            <span className="bg-fg text-canvas grid h-6 w-6 shrink-0 place-items-center rounded-full">
              <Check size={13} strokeWidth={3} aria-hidden />
            </span>
            <span className="sr-only md:hidden">{label} done</span>
            <span className="text-subtle hidden text-[14px] whitespace-nowrap md:inline">
              {label}
            </span>
          </span>
        ) : (
          <span className="flex items-center gap-2">
            <span className="border-line text-subtle grid h-6 w-6 shrink-0 place-items-center rounded-full border text-xs">
              {step}
            </span>
            <span className="sr-only md:hidden">{label}</span>
            <span className="text-subtle hidden text-[14px] whitespace-nowrap md:inline">
              {label}
            </span>
          </span>
        );
        return (
          <li key={label} className="flex min-w-0 items-center gap-2">
            {index > 0 && <span aria-hidden className="bg-line h-px w-4 shrink-0 sm:w-6" />}
            {href ? (
              <a href={href} className="rounded-full transition-opacity hover:opacity-80">
                {content}
              </a>
            ) : (
              content
            )}
          </li>
        );
      })}
    </ol>
  );
}
