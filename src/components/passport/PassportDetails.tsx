import Link from "@/components/ui/Link";
import { ChevronRight, Plus } from "lucide-react";
import { passMarkShort, type LevelValue } from "@/lib/constants";
import { DEFAULT_CMS_CONFIG } from "@/lib/cms/defaults";
import { sortedLevels } from "@/lib/cms/helpers";
import type { CmsLevelConfig } from "@/lib/cms/types";

export function LevelsGuide({
  current,
  levels = DEFAULT_CMS_CONFIG.levels,
  heading = "How levels work",
}: {
  current?: LevelValue;
  levels?: readonly CmsLevelConfig[];
  heading?: string;
}) {
  const list = sortedLevels(levels);
  return (
    <section className="mt-8" aria-labelledby="levels-heading">
      <h2 id="levels-heading" className="text-fg text-[18px] font-bold">
        {heading}
      </h2>
      <ul className="mt-3 space-y-2">
        {list.map((lvl) => {
          const on = lvl.level === current;
          return (
            <li
              key={lvl.level}
              aria-current={on ? "true" : undefined}
              className={`rounded-2xl px-4 py-3.5 ${on ? "border-accent bg-surface border-2" : "border-2 border-transparent"}`}
            >
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-fg text-[16px]">
                  <span className="font-bold whitespace-nowrap">Level {lvl.level}</span>
                  <span className="ml-2 font-semibold">{lvl.name}</span>
                </p>
                <span className="bg-accent-soft text-accent shrink-0 rounded-full px-2.5 py-0.5 text-[13px] font-semibold">
                  {passMarkShort(lvl.level, list)}
                </span>
              </div>
              <p className="text-subtle mt-1 text-[15px]">{lvl.paySummary}</p>
              {!lvl.online && (
                <p className="text-accent mt-1.5 text-sm font-semibold">
                  {/only$/i.test(lvl.where.trim()) ? lvl.where : `${lvl.where} only`}
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function AddSkillRow({
  href,
  label = "Add a skill to your passport",
}: {
  href: string;
  label?: string;
}) {
  return (
    <Link
      href={href}
      className="bg-surface hover:bg-canvas mt-4 flex items-center gap-4 rounded-2xl px-4 py-4 transition-colors"
    >
      <Plus size={22} className="text-fg" aria-hidden />
      <span className="text-fg flex-1 text-[17px]">{label}</span>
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
