import Link from "@/components/ui/Link";
import { Check, ChevronRight, Plus } from "lucide-react";
import { LEVEL_INFO, passMarkShort, type LevelValue } from "@/lib/constants";
import type { PassportView } from "@/lib/passport/types";

const LEVELS: LevelValue[] = [1, 2, 3];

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
