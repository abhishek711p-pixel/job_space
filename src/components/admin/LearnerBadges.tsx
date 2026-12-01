import { LEVEL_INFO, passMarkLabel, type LevelValue } from "@/lib/constants";
import type { CmsLevelConfig } from "@/lib/cms/types";
import { findLevelConfig } from "@/lib/cms/helpers";
import { toLevel } from "@/lib/qualify/rules";

const LEVEL_TONE: Record<number, string> = {
  1: "bg-canvas text-fg border-line border",
  2: "bg-accent-soft text-accent",
  3: "bg-success-soft text-success",
};

export function PassportBadge({
  level,
  valid,
  levels,
}: {
  level: number | null;
  valid: boolean;
  levels?: readonly CmsLevelConfig[];
}) {
  const l = toLevel(level, levels);
  if (!l) {
    return (
      <span className="border-line text-subtle inline-flex rounded-full border px-2.5 py-1 text-[13px] font-semibold">
        No passport
      </span>
    );
  }
  const info = levels ? findLevelConfig(levels, l) : LEVEL_INFO[l];
  const tone = LEVEL_TONE[l] ?? "bg-accent-soft text-accent";
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[13px] font-semibold ${
        valid ? tone : "bg-canvas text-subtle border-line border line-through"
      }`}
      title={valid ? (info?.name ?? `Level ${l}`) : "Expired"}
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
export function AttemptResult({
  attempt,
  levels,
}: {
  attempt: Attempt;
  levels?: readonly CmsLevelConfig[];
}) {
  const target: LevelValue = toLevel(attempt.targetLevel, levels) ?? 1;
  if (attempt.status === "RESULT_DECLARED") {
    return attempt.level ? (
      <span className="bg-success-soft text-success inline-flex rounded-full px-2.5 py-1 text-[13px] font-semibold">
        Passed
      </span>
    ) : (
      <span
        className="bg-danger-soft text-danger inline-flex rounded-full px-2.5 py-1 text-[13px] font-semibold"
        title={`Needed ${passMarkLabel(target, levels)}`}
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
