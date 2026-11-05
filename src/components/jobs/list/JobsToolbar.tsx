"use client";

import { useRef, useState } from "react";
import { ListFilter, Search, X } from "lucide-react";
import Select from "@/components/ui/Select";
import FilterSheet from "@/components/jobs/list/FilterSheet";
import { useJobsNav } from "@/components/jobs/list/JobsNav";
import {
  EXPERIENCE_LABELS,
  JOB_TYPE_LABELS,
  WORK_MODE_LABELS,
  type ExperienceBand,
  type JobTypeValue,
  type WorkModeValue,
} from "@/lib/constants";
import { formatLpa } from "@/lib/format";
import {
  QUICK_FRESHER,
  QUICK_MIN_SALARY,
  QUICK_REMOTE,
  sheetFilterCount,
  type ListFilterKey,
} from "@/lib/jobs/list-params";

type Props = { cities: string[]; categories: { slug: string; name: string }[] };

const chipBase =
  "flex shrink-0 items-center gap-1.5 rounded-full border px-4 py-2 text-[15px] font-medium transition-colors";
const chipOff = "border-line bg-surface text-fg hover:bg-canvas";
const chipOn = "border-fg bg-fg text-canvas";

export default function JobsToolbar({ cities, categories }: Props) {
  const { filters, navigate } = useJobsNav();
  const inputRef = useRef<HTMLInputElement>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  // Keep the box in sync when the URL changes from elsewhere (Clear all, a chip).
  const urlSearch = filters.search ?? "";
  const [search, setSearch] = useState(urlSearch);
  const [syncedSearch, setSyncedSearch] = useState(urlSearch);
  if (urlSearch !== syncedSearch) {
    setSyncedSearch(urlSearch);
    setSearch(urlSearch);
  }

  const location = filters.location ?? "";
  const locationOptions =
    location && !cities.includes(location) && location !== "Remote"
      ? [location, ...cities]
      : cities;

  const quick = [
    { label: "Remote", key: "workMode" as const, value: QUICK_REMOTE },
    { label: "Freshers", key: "experience" as const, value: QUICK_FRESHER },
    { label: "₹8 LPA+", key: "minSalary" as const, value: QUICK_MIN_SALARY },
  ];

  // Active filters that are not one of the quick chips, so they stay visible and removable.
  const extra: { key: ListFilterKey; label: string }[] = [];
  if (filters.type)
    extra.push({
      key: "type",
      label: JOB_TYPE_LABELS[filters.type as JobTypeValue] ?? filters.type,
    });
  if (filters.category) {
    extra.push({
      key: "category",
      label: categories.find((c) => c.slug === filters.category)?.name ?? filters.category,
    });
  }
  if (filters.workMode && filters.workMode !== QUICK_REMOTE) {
    extra.push({
      key: "workMode",
      label: WORK_MODE_LABELS[filters.workMode as WorkModeValue] ?? filters.workMode,
    });
  }
  if (filters.experience && filters.experience !== QUICK_FRESHER) {
    extra.push({
      key: "experience",
      label: EXPERIENCE_LABELS[filters.experience as ExperienceBand] ?? filters.experience,
    });
  }
  if (filters.minSalary && filters.minSalary !== QUICK_MIN_SALARY) {
    extra.push({ key: "minSalary", label: `${formatLpa(Number(filters.minSalary))}+` });
  }

  const badge = sheetFilterCount(filters);

  return (
    <div className="pt-2">
      <div className="flex items-stretch gap-3">
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            navigate({ search: search.trim() || null });
            inputRef.current?.blur();
          }}
          className="border-line bg-surface shadow-search-sm flex min-w-0 flex-1 items-center gap-2 rounded-2xl border p-1.5 pl-3.5"
        >
          <Search size={20} className="text-subtle shrink-0" aria-hidden />
          <label htmlFor="jobs-search" className="sr-only">
            Role, skill or company
          </label>
          <input
            ref={inputRef}
            id="jobs-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Role, skill or company"
            enterKeyHint="search"
            autoComplete="off"
            maxLength={100}
            className="text-fg placeholder:text-muted min-w-0 flex-1 bg-transparent py-2 text-[16px] focus:outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          {search && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                if (filters.search) navigate({ search: null });
                inputRef.current?.focus();
              }}
              aria-label="Clear search"
              className="text-subtle hover:text-fg grid h-8 w-8 shrink-0 place-items-center rounded-full"
            >
              <X size={16} aria-hidden />
            </button>
          )}
          <div className="shrink-0">
            <label htmlFor="jobs-location" className="sr-only">
              Location
            </label>
            <Select
              id="jobs-location"
              value={location}
              onChange={(e) => navigate({ location: e.target.value || null })}
              hideChevron
              className="bg-canvas min-h-0 w-auto max-w-[9.5rem] truncate border-transparent py-2.5 text-[15px] font-semibold"
            >
              <option value="">Anywhere</option>
              <option value="Remote">Remote</option>
              {locationOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </div>
        </form>

        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          aria-label={badge ? `Filters, ${badge} applied` : "Filters"}
          className="border-line bg-surface text-fg hover:bg-canvas relative grid w-[3.75rem] shrink-0 place-items-center rounded-2xl border transition-colors"
        >
          <ListFilter size={20} aria-hidden />
          {badge > 0 && (
            <span className="bg-accent absolute -top-1.5 -right-1.5 grid h-5 min-w-5 place-items-center rounded-full px-1 text-xs font-bold text-white">
              {badge}
            </span>
          )}
        </button>
      </div>

      <ul className="-mx-4 mt-4 flex [scrollbar-width:none] gap-2.5 overflow-x-auto px-4 pb-1 [&::-webkit-scrollbar]:hidden">
        {quick.map(({ label, key, value }) => {
          const on = filters[key] === value;
          return (
            <li key={label}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => navigate({ [key]: on ? null : value })}
                className={`${chipBase} ${on ? chipOn : chipOff}`}
              >
                {label}
              </button>
            </li>
          );
        })}
        {extra.map(({ key, label }) => (
          <li key={key}>
            <button
              type="button"
              onClick={() => navigate({ [key]: null })}
              aria-label={`Remove filter ${label}`}
              className={`${chipBase} ${chipOn}`}
            >
              {label}
              <X size={14} aria-hidden />
            </button>
          </li>
        ))}
      </ul>

      <FilterSheet open={sheetOpen} onClose={() => setSheetOpen(false)} categories={categories} />
    </div>
  );
}
