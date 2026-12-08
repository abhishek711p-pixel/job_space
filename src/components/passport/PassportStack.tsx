import { Check } from "lucide-react";
import type { CmsLevelConfig } from "@/lib/cms/types";
import type { PassportView } from "@/lib/passport/types";

/** The passport with two loose sheets behind it, the way the desktop design shows it. */
export default function PassportStack({
  children,
  sheets = "always",
  className = "",
}: {
  children: React.ReactNode;
  /** "desktop" draws the sheets from desktop width up only. */
  sheets?: "always" | "desktop";
  className?: string;
}) {
  const shown = sheets === "desktop" ? "hidden lg:block" : "";
  return (
    <div className={`relative isolate ${className}`}>
      <span
        aria-hidden
        className={`${shown} absolute top-8 right-4 -bottom-3 -left-5 -z-20 -rotate-3 rounded-[18px] bg-[#f2f1ec] shadow-[0_20px_40px_rgb(0_0_0/0.18)] dark:bg-[#2a2d30]`}
      />
      <span
        aria-hidden
        className={`${shown} absolute inset-x-0 top-2 bottom-2 -z-10 rotate-[4deg] rounded-[18px] bg-[linear-gradient(153deg,#e97862_8%,#d2614b_92%)] shadow-[0_30px_60px_rgb(150_61_44/0.35)]`}
      />
      {children}
    </div>
  );
}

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
        <div className="mt-1.5 flex gap-1" aria-hidden>
          {Array.from({ length: passport.applicationsTotal }, (_, i) => (
            <span
              key={i}
              className={`h-1.5 flex-1 rounded-full ${i < passport.applicationsLeft ? "bg-accent" : "bg-line"}`}
            />
          ))}
        </div>
      </div>
    </>
  );
}
