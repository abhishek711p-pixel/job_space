"use client";

import { Building2, Globe, Laptop } from "lucide-react";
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
  ON_SITE: Building2,
  HYBRID: Laptop,
  REMOTE: Globe,
};

const chip = (on: boolean) =>
  `rounded-xl border px-3 py-2 text-[13px] font-medium transition-colors focus:outline-none focus-visible:ring-[3px] focus-visible:ring-accent-soft ${
    on ? "border-accent bg-accent-soft text-fg" : "border-line bg-surface text-fg hover:bg-canvas"
  }`;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="border-line border-t p-5 first:border-t-0">
      <legend className="sr-only">{title}</legend>
      <p className="text-fg text-[14px] font-semibold" aria-hidden>
        {title}
      </p>
      <div className="mt-3">{children}</div>
    </fieldset>
  );
}

/**
 * Filters as a sidebar on laptops. Each tap applies at once (phones use the
 * Filters sheet instead). Tapping the selected option again clears it.
 */
export default function FilterSidebar({
  categories,
}: {
  categories: { slug: string; name: string }[];
}) {
  const { filters, navigate } = useJobsNav();
  const toggle = (key: ListFilterKey, value: string) =>
    navigate({ [key]: filters[key] === value ? null : value });

  return (
    <aside
      aria-label="Filters"
      className="border-line bg-surface sticky top-24 hidden max-h-[calc(100dvh-7rem)] overflow-y-auto rounded-2xl border shadow-sm lg:block"
    >
      <Section title="Experience">
        <div className="flex flex-wrap gap-1.5">
          {EXPERIENCE_BANDS.map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={filters.experience === v}
              onClick={() => toggle("experience", v)}
              className={chip(filters.experience === v)}
            >
              {EXPERIENCE_LABELS[v]}
            </button>
          ))}
        </div>
      </Section>

      <Section title="Salary">
        <div className="flex flex-wrap gap-1.5">
          {MIN_SALARY_LPA.map((lpa) => {
            const value = String(lpa * 100_000);
            return (
              <button
                key={lpa}
                type="button"
                aria-pressed={filters.minSalary === value}
                onClick={() => toggle("minSalary", value)}
                className={chip(filters.minSalary === value)}
              >
                ₹{lpa} LPA+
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
                className={`${chip(filters.workMode === v)} flex flex-col items-center gap-1.5 px-1 py-2.5`}
              >
                <Icon size={16} aria-hidden />
                {WORK_MODE_LABELS[v]}
              </button>
            );
          })}
        </div>
      </Section>

      <Section title="Job type">
        <div className="space-y-1">
          {JOB_TYPES.map((v) => {
            const on = filters.type === v;
            return (
              <button
                key={v}
                type="button"
                role="checkbox"
                aria-checked={on}
                onClick={() => toggle("type", v)}
                className="text-fg hover:bg-canvas flex w-full items-center gap-2.5 rounded-lg px-1 py-1.5 text-left text-[14px]"
              >
                <span
                  aria-hidden
                  className={`grid h-4 w-4 shrink-0 place-items-center rounded border ${
                    on ? "border-accent bg-accent" : "border-line bg-surface"
                  }`}
                >
                  {on && <span className="h-1.5 w-1.5 rounded-sm bg-white" />}
                </span>
                {JOB_TYPE_LABELS[v]}
              </button>
            );
          })}
        </div>
      </Section>

      {categories.length > 0 && (
        <Section title="Category">
          <div className="flex flex-wrap gap-1.5">
            {categories.map((c) => (
              <button
                key={c.slug}
                type="button"
                aria-pressed={filters.category === c.slug}
                onClick={() => toggle("category", c.slug)}
                className={chip(filters.category === c.slug)}
              >
                {c.name}
              </button>
            ))}
          </div>
        </Section>
      )}

      <div className="border-line border-t p-5">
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
          className="border-line bg-canvas text-fg hover:bg-surface w-full rounded-xl border py-2.5 text-[14px] font-semibold transition-colors disabled:opacity-50"
        >
          Clear all filters
        </button>
      </div>
    </aside>
  );
}
