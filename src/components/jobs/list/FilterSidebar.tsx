"use client";

import { ArrowLeftRight, Building2, House } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useJobsNav } from "@/components/jobs/list/JobsNav";
import {
  EXPERIENCE_BANDS,
  EXPERIENCE_LABELS,
  JOB_TYPES,
  JOB_TYPE_LABELS,
  MIN_SALARY_LPA,
  WORK_MODES,
  WORK_MODE_LABELS,
  type WorkModeValue,
} from "@/lib/constants";
import { hasAnyFilter, type ListFilterKey } from "@/lib/jobs/list-params";

const MODE_ICONS: Record<WorkModeValue, LucideIcon> = {
  // Office, office and home in turns, home.
  ON_SITE: Building2,
  HYBRID: ArrowLeftRight,
  REMOTE: House,
};

const SIDEBAR_KEYS = ["experience", "minSalary", "workMode", "type", "category"] as const;

const option = (on: boolean) =>
  `flex h-9 items-center justify-center rounded-lg border px-2 text-[13px] font-medium whitespace-nowrap transition-colors focus:outline-none focus-visible:ring-[3px] focus-visible:ring-accent-soft ${
    on
      ? "border-accent bg-accent-soft text-accent"
      : "border-line bg-surface text-fg hover:border-fg/25 hover:bg-canvas"
  }`;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="border-line border-t px-5 py-4">
      <legend className="sr-only">{title}</legend>
      <p className="text-subtle text-[12px] font-semibold tracking-wide uppercase" aria-hidden>
        {title}
      </p>
      <div className="mt-2.5">{children}</div>
    </fieldset>
  );
}

export default function FilterSidebar({
  categories,
  salarySteps = MIN_SALARY_LPA,
}: {
  categories: { slug: string; name: string }[];
  salarySteps?: readonly number[];
}) {
  const { filters, navigate } = useJobsNav();
  const toggle = (key: ListFilterKey, value: string) =>
    navigate({ [key]: filters[key] === value ? null : value });
  const active = SIDEBAR_KEYS.filter((k) => Boolean(filters[k])).length;

  return (
    <aside
      aria-label="Filters"
      className="border-line bg-surface sticky top-24 hidden max-h-[calc(100dvh-7rem)] overflow-y-auto rounded-2xl border shadow-sm lg:block"
    >
      <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-3">
        <p className="text-fg text-[16px] font-semibold">
          Filters
          {active > 0 && (
            <span className="bg-accent ml-2 inline-grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-[12px] font-semibold text-white tabular-nums">
              {active}
            </span>
          )}
        </p>
        <button
          type="button"
          disabled={!hasAnyFilter(filters)}
          onClick={() =>
            navigate({
              type: null,
              category: null,
              workMode: null,
              experience: null,
              minSalary: null,
              location: null,
              search: null,
            })
          }
          className="text-accent text-[14px] font-medium hover:underline disabled:invisible"
        >
          Clear all
        </button>
      </div>

      <Section title="Experience">
        <div className="grid grid-cols-2 gap-2">
          {EXPERIENCE_BANDS.map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={filters.experience === v}
              onClick={() => toggle("experience", v)}
              className={option(filters.experience === v)}
            >
              {EXPERIENCE_LABELS[v]}
            </button>
          ))}
        </div>
      </Section>

      <Section title="Minimum salary">
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            aria-pressed={!filters.minSalary}
            onClick={() => navigate({ minSalary: null })}
            className={option(!filters.minSalary)}
          >
            Any
          </button>
          {salarySteps.map((lpa) => {
            const value = String(lpa * 100_000);
            return (
              <button
                key={lpa}
                type="button"
                aria-pressed={filters.minSalary === value}
                aria-label={`₹${lpa} LPA or more`}
                onClick={() => toggle("minSalary", value)}
                className={option(filters.minSalary === value)}
              >
                ₹{lpa}L+
              </button>
            );
          })}
        </div>
      </Section>

      <Section title="Work mode">
        <div className="grid grid-cols-3 gap-2">
          {WORK_MODES.map((v) => {
            const Icon = MODE_ICONS[v];
            return (
              <button
                key={v}
                type="button"
                aria-pressed={filters.workMode === v}
                onClick={() => toggle("workMode", v)}
                className={`${option(filters.workMode === v)} h-auto flex-col gap-1 py-2.5`}
              >
                <Icon size={16} aria-hidden />
                {WORK_MODE_LABELS[v]}
              </button>
            );
          })}
        </div>
      </Section>

      <Section title="Job type">
        <div role="radiogroup" aria-label="Job type" className="-mx-2 space-y-0.5">
          {JOB_TYPES.map((v) => {
            const on = filters.type === v;
            return (
              <button
                key={v}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => toggle("type", v)}
                className="text-fg hover:bg-canvas flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left text-[14px] transition-colors"
              >
                <span
                  aria-hidden
                  className={`grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full border transition-colors ${
                    on ? "border-accent" : "border-line bg-surface"
                  }`}
                >
                  {on && <span className="bg-accent h-2.5 w-2.5 rounded-full" />}
                </span>
                {JOB_TYPE_LABELS[v]}
              </button>
            );
          })}
        </div>
      </Section>

      {categories.length > 0 && (
        <Section title="Category">
          <div className="flex flex-wrap gap-2">
            {categories.map((c) => (
              <button
                key={c.slug}
                type="button"
                aria-pressed={filters.category === c.slug}
                onClick={() => toggle("category", c.slug)}
                className={option(filters.category === c.slug)}
              >
                {c.name}
              </button>
            ))}
          </div>
        </Section>
      )}
    </aside>
  );
}
