/**
 * The four area scores as bars, with the pass mark drawn on each. Areas under the
 * mark are red so the learner sees at once where they fell short.
 */
export default function AreaScores({
  areas,
  passMark,
}: {
  areas: { label: string; score: number }[];
  /** Score needed for Level 1, 0 to 100. */
  passMark: number;
}) {
  if (areas.length === 0) return null;
  return (
    <ul className="space-y-4">
      {areas.map((a) => {
        const short = a.score < passMark;
        return (
          <li key={a.label}>
            <div className="flex items-baseline justify-between gap-3 text-[15px]">
              <span className="text-fg">{a.label}</span>
              <span className={`font-semibold tabular-nums ${short ? "text-danger" : "text-fg"}`}>
                {a.score}%
              </span>
            </div>
            <div className="bg-canvas border-line relative mt-1.5 h-2.5 overflow-hidden rounded-full border">
              <div
                className={`h-full rounded-full ${short ? "bg-danger" : "bg-success"}`}
                style={{ width: `${Math.max(0, Math.min(100, a.score))}%` }}
              />
              <span
                aria-hidden
                className="bg-fg/50 absolute inset-y-0 w-0.5"
                style={{ left: `${passMark}%` }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
