import { LEVEL_INFO, passMarkLabel, type LevelValue } from "@/lib/constants";
import { toLevel } from "@/lib/qualify/rules";

const LEVEL_TONE: Record<LevelValue, string> = {
  1: "bg-canvas text-fg border-line border",
  2: "bg-accent-soft text-accent",
  3: "bg-success-soft text-success",
};

export function PassportBadge({ level, valid }: { level: number | null; valid: boolean }) {
  const l = toLevel(level);
  if (!l) {
    return (
      <span className="border-line text-subtle inline-flex rounded-full border px-2.5 py-1 text-[13px] font-semibold">
        No passport
      </span>
    );
  }
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[13px] font-semibold ${
        valid ? LEVEL_TONE[l] : "bg-canvas text-subtle border-line border line-through"
      }`}
      title={valid ? LEVEL_INFO[l].name : "Expired"}
    >
      Level {l}
      {!valid && <span className="no-underline"> · expired</span>}
    </span>
  );
}

type Attempt = {
  status: string;
  level: number | null;
  targetLevel: number;
  scorePercent: number | null;
};

/** Passed, Failed, Absent, Booked or Cancelled, with the pass mark on a fail. */
export function AttemptResult({ attempt }: { attempt: Attempt }) {
  const target = toLevel(attempt.targetLevel) ?? 1;
  if (attempt.status === "RESULT_DECLARED") {
    return attempt.level ? (
      <span className="bg-success-soft text-success inline-flex rounded-full px-2.5 py-1 text-[13px] font-semibold">
        Passed
      </span>
    ) : (
      <span
        className="bg-danger-soft text-danger inline-flex rounded-full px-2.5 py-1 text-[13px] font-semibold"
        title={`Needed ${passMarkLabel(target)}`}
      >
        Failed
      </span>
    );
  }
  const label: Record<string, string> = {
    ABSENT: "Absent",
    BOOKED: "Booked",
    CANCELLED: "Cancelled",
  };
  return (
    <span className="bg-canvas text-subtle border-line inline-flex rounded-full border px-2.5 py-1 text-[13px] font-semibold">
      {label[attempt.status] ?? attempt.status}
    </span>
  );
}
