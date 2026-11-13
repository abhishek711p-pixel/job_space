import { Check } from "lucide-react";

const LABELS = ["Sign in", "Profile", "Qualify", "Apply", "Done"] as const;

/** Five step progress for the apply journey. Only the current step shows its name. */
export default function ApplySteps({ current }: { current: 1 | 2 | 3 | 4 | 5 }) {
  return (
    <ol
      aria-label={`Step ${current} of ${LABELS.length}: ${LABELS[current - 1]}`}
      className="flex items-center gap-2"
    >
      {LABELS.map((label, index) => {
        const step = index + 1;
        const done = step < current;
        const active = step === current;
        return (
          <li key={label} className="flex min-w-0 items-center gap-2">
            {index > 0 && <span aria-hidden className="bg-line h-px w-4 shrink-0 sm:w-6" />}
            {active ? (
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
            )}
          </li>
        );
      })}
    </ol>
  );
}
