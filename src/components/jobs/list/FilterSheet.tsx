"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { useJobsNav } from "@/components/jobs/list/JobsNav";
import {
  EXPERIENCE_BANDS,
  EXPERIENCE_LABELS,
  JOB_SORT_LABELS,
  JOB_TYPES,
  JOB_TYPE_LABELS,
  MIN_SALARY_LPA,
  WORK_MODES,
  WORK_MODE_LABELS,
} from "@/lib/constants";
import { applyChanges, countLabel, filtersQuery, type ListFilters } from "@/lib/jobs/list-params";

type Props = {
  open: boolean;
  onClose: () => void;
  categories: { slug: string; name: string }[];
};

type Option = { value: string; label: string };
type SheetKey = "type" | "workMode" | "experience" | "category" | "minSalary" | "sort";

const SHEET_KEYS: SheetKey[] = ["type", "workMode", "experience", "category", "minSalary", "sort"];

function Pills({
  legend,
  options,
  value,
  onChange,
}: {
  legend: string;
  options: Option[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <fieldset className="mt-6">
      <legend className="text-fg text-[15px] font-semibold">{legend}</legend>
      <div className="mt-3 flex flex-wrap gap-2">
        {options.map((o) => {
          const on = value === o.value;
          return (
            <button
              key={o.value || "any"}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(o.value)}
              className={`rounded-full border px-4 py-2 text-[15px] font-medium transition-colors ${
                on
                  ? "border-fg bg-fg text-canvas"
                  : "border-line bg-surface text-fg hover:bg-canvas"
              }`}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

const any = (label = "Any"): Option => ({ value: "", label });

/** Bottom sheet with every filter. Changes stay in a draft until "Show jobs". */
export default function FilterSheet({ open, onClose, categories }: Props) {
  const { filters, navigate } = useJobsNav();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState<ListFilters>(filters);
  const [count, setCount] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setDraft(filters);
      setCount(null);
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open, filters]);

  // Live "Show N jobs" while the user picks.
  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      const params = new URLSearchParams(filtersQuery(draft));
      params.set("limit", "1");
      try {
        const res = await fetch(`/api/jobs?${params.toString()}`, { signal: controller.signal });
        if (!res.ok) return;
        const json: { pagination: { total: number; totalIsCapped?: boolean } } = await res.json();
        setCount(countLabel(json.pagination.total, Boolean(json.pagination.totalIsCapped)));
      } catch {
        // cancelled or offline; keep the last count
      }
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [open, draft]);

  const set = (key: SheetKey) => (value: string) =>
    setDraft((d) => applyChanges(d, { [key]: value || null }));

  const sortOptions: Option[] = [
    ...(draft.search ? [{ value: "relevance", label: JOB_SORT_LABELS.relevance }] : []),
    { value: draft.search ? "recent" : "", label: JOB_SORT_LABELS.recent },
    { value: "oldest", label: JOB_SORT_LABELS.oldest },
    { value: "salary_desc", label: JOB_SORT_LABELS.salary_desc },
    { value: "salary_asc", label: JOB_SORT_LABELS.salary_asc },
  ];
  const sortValue =
    draft.sort === "recent" && !draft.search
      ? ""
      : (draft.sort ?? (draft.search ? "relevance" : ""));

  function apply() {
    const changes = Object.fromEntries(SHEET_KEYS.map((k) => [k, draft[k] ?? null]));
    navigate(changes);
    onClose();
  }

  function clearAll() {
    setDraft((d) => applyChanges(d, Object.fromEntries(SHEET_KEYS.map((k) => [k, null]))));
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      aria-labelledby="filter-title"
      className="bg-surface text-fg m-0 mt-auto max-h-[88dvh] w-full max-w-none rounded-t-3xl p-0 backdrop:bg-black/40 md:m-auto md:max-w-lg md:rounded-3xl"
    >
      <div className="flex max-h-[88dvh] flex-col">
        <div className="border-line flex items-center justify-between border-b px-5 py-4">
          <h2 id="filter-title" className="text-[19px] font-bold tracking-tight">
            Filters
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close filters"
            className="text-subtle hover:bg-canvas hover:text-fg grid h-9 w-9 place-items-center rounded-full"
          >
            <X size={20} aria-hidden />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 pb-6">
          <Pills
            legend="Job type"
            value={draft.type ?? ""}
            onChange={set("type")}
            options={[any(), ...JOB_TYPES.map((v) => ({ value: v, label: JOB_TYPE_LABELS[v] }))]}
          />
          <Pills
            legend="Work mode"
            value={draft.workMode ?? ""}
            onChange={set("workMode")}
            options={[any(), ...WORK_MODES.map((v) => ({ value: v, label: WORK_MODE_LABELS[v] }))]}
          />
          <Pills
            legend="Experience"
            value={draft.experience ?? ""}
            onChange={set("experience")}
            options={[
              any(),
              ...EXPERIENCE_BANDS.map((v) => ({ value: v, label: EXPERIENCE_LABELS[v] })),
            ]}
          />
          <Pills
            legend="Minimum salary"
            value={draft.minSalary ?? ""}
            onChange={set("minSalary")}
            options={[
              any(),
              ...MIN_SALARY_LPA.map((lpa) => ({
                value: String(lpa * 100_000),
                label: `₹${lpa} LPA+`,
              })),
            ]}
          />
          {categories.length > 0 && (
            <Pills
              legend="Category"
              value={draft.category ?? ""}
              onChange={set("category")}
              options={[any("All"), ...categories.map((c) => ({ value: c.slug, label: c.name }))]}
            />
          )}
          <Pills legend="Sort by" value={sortValue} onChange={set("sort")} options={sortOptions} />
          {(draft.sort === "salary_desc" || draft.sort === "salary_asc") && (
            <p className="text-subtle mt-2 text-sm">
              Salary sorting shows only jobs that list a salary.
            </p>
          )}
        </div>

        <div className="border-line flex gap-3 border-t px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={clearAll}
            className="border-line text-fg hover:bg-canvas rounded-2xl border px-5 py-3.5 text-[15px] font-semibold"
          >
            Clear all
          </button>
          <button
            type="button"
            onClick={apply}
            className="bg-accent shadow-accent flex-1 rounded-2xl py-3.5 text-[16px] font-semibold text-white transition hover:brightness-95"
          >
            {count ? `Show ${count}` : "Show jobs"}
          </button>
        </div>
      </div>
    </dialog>
  );
}
