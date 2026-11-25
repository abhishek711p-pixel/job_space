import Link from "@/components/ui/Link";
import { Check, ChevronRight, Plus } from "lucide-react";
import { LEVEL_INFO, passMarkShort, type LevelValue } from "@/lib/constants";
import type { PassportView } from "@/lib/passport/types";

const LEVELS: LevelValue[] = [1, 2, 3];

export function PassportSummary({ passport }: { passport: PassportView }) {
  const info = LEVEL_INFO[passport.level];
  const round = passport.round === "centre" ? "PW centre round" : "Online round";
  return (
    <section className="border-line bg-surface mt-6 rounded-2xl border p-5">
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="text-fg flex items-center gap-2 text-[16px] font-semibold">
          <span className="bg-accent h-2.5 w-2.5 rounded-full" aria-hidden />
          Level {passport.level} · {info.name}
        </span>
        <span className="text-subtle text-[15px]">
          {passport.score}% · {round}
        </span>
      </p>
      <p className="text-subtle mt-2 text-[15px]">Valid to {passport.validTo}</p>

      <ul className="mt-4 space-y-2.5">
        {info.perks.map((perk) => (
          <li key={perk} className="text-fg flex items-center gap-3 text-[16px]">
            <Check size={16} className="text-success shrink-0" aria-hidden />
            {perk}
          </li>
        ))}
      </ul>

      <div className="mt-5 flex items-center justify-between">
        <span className="text-fg text-[16px]">Applications left</span>
        <span className="text-fg text-[18px] font-bold">
          {passport.applicationsLeft} of {passport.applicationsTotal}
        </span>
      </div>
      <div className="mt-3 flex gap-1.5" aria-hidden>
        {Array.from({ length: passport.applicationsTotal }, (_, i) => (
          <span
            key={i}
            className={`h-1.5 flex-1 rounded-full ${i < passport.applicationsLeft ? "bg-accent" : "bg-line"}`}
          />
        ))}
      </div>
    </section>
  );
}

export function LevelsGuide({ current }: { current?: LevelValue }) {
  return (
    <section className="mt-8" aria-labelledby="levels-heading">
      <h2 id="levels-heading" className="text-fg text-[18px] font-bold">
        How levels work
      </h2>
      <ul className="mt-3 space-y-2">
        {LEVELS.map((level) => {
          const info = LEVEL_INFO[level];
          const on = level === current;
          return (
            <li
              key={level}
              aria-current={on ? "true" : undefined}
              className={`rounded-2xl px-4 py-3.5 ${on ? "border-accent bg-surface border-2" : "border-2 border-transparent"}`}
            >
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-fg text-[16px]">
                  <span className="font-bold">Level {level}</span>
                  <span className="ml-2 font-semibold">{info.name}</span>
                </p>
                <span className="text-subtle text-[15px] font-semibold">
                  {passMarkShort(level)}
                </span>
              </div>
              <p className="text-subtle mt-1 text-[15px]">{info.pay}</p>
              {!info.online && (
                <p className="text-accent mt-1.5 text-sm font-semibold">PW centre round only</p>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function AddSkillRow({ href }: { href: string }) {
  return (
    <Link
      href={href}
      className="bg-surface hover:bg-canvas mt-4 flex items-center gap-4 rounded-2xl px-4 py-4 transition-colors"
    >
      <Plus size={22} className="text-fg" aria-hidden />
      <span className="text-fg flex-1 text-[17px]">Add a skill to your passport</span>
      <ChevronRight size={18} className="text-subtle" aria-hidden />
    </Link>
  );
}

export function PassportFacts({ rows }: { rows: { label: string; value: string }[] }) {
  return (
    <dl className="border-line bg-surface mt-4 divide-y rounded-2xl border px-5">
      {rows.map((row) => (
        <div key={row.label} className="border-line flex items-center justify-between gap-4 py-4">
          <dt className="text-subtle text-[16px]">{row.label}</dt>
          <dd className="text-fg text-[17px] font-bold">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}
