import { Check } from "lucide-react";
import type { CmsLevelConfig } from "@/lib/cms/types";
import type { PassportView } from "@/lib/passport/types";

/** Level, round, validity, what the level opens and the applications left. */
export function PassportSummaryBody({
  passport,
  level,
}: {
  passport: PassportView;
  level: CmsLevelConfig | undefined;
}) {
  return (
    <>
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="bg-accent/20 text-fg flex h-[26px] items-center gap-1.5 rounded-full px-2.5 text-[12.5px] font-semibold">
            <span aria-hidden className="bg-accent h-2 w-2 rounded-full" />
            Level {passport.level}
            {level ? ` · ${level.name}` : ""}
          </span>
          <span className="text-subtle text-[12px]">
            {passport.score}% · {passport.round === "centre" ? "PW centre" : "Online"} round
          </span>
        </div>
        <p className="text-subtle mt-2 text-[12px]">Valid to {passport.validTo}</p>
      </div>
      {level && level.perks.length > 0 && (
        <ul className="flex flex-col gap-1.5">
          {level.perks.map((perk) => (
            <li key={perk} className="text-fg/85 flex gap-2 text-[13.5px] leading-[19px]">
              <Check
                size={13}
                strokeWidth={2.5}
                className="text-success mt-[3px] shrink-0"
                aria-hidden
              />
              {perk}
            </li>
          ))}
        </ul>
      )}
      <div>
        <div className="text-fg/85 flex items-center justify-between">
          <span className="text-[14px]">Applications left</span>
          <span className="text-[15px] font-bold tabular-nums">
            {passport.applicationsLeft} of {passport.applicationsTotal}
          </span>
        </div>
        <AllowanceBar left={passport.applicationsLeft} total={passport.applicationsTotal} />
      </div>
    </>
  );
}

/** One segment per application up to 10; a single bar beyond that, so it stays readable. */
function AllowanceBar({ left, total }: { left: number; total: number }) {
  if (total <= 10) {
    return (
      <div className="mt-1.5 flex gap-1" aria-hidden>
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            className={`h-1.5 flex-1 rounded-full ${i < left ? "bg-accent" : "bg-line"}`}
          />
        ))}
      </div>
    );
  }
  return (
    <div className="bg-line mt-1.5 h-1.5 overflow-hidden rounded-full" aria-hidden>
      <span
        className="bg-accent block h-full rounded-full"
        style={{ width: `${Math.min(100, (left / total) * 100)}%` }}
      />
    </div>
  );
}
