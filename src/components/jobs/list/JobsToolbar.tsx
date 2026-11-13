"use client";

import { useRef, useState } from "react";
import { ListFilter, Search, X } from "lucide-react";
import Dropdown from "@/components/ui/Dropdown";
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
  "flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border text-[15px] font-medium transition-colors focus:outline-none focus-visible:ring-[3px] focus-visible:ring-accent-soft";
const chipOff = "border-line bg-surface text-fg hover:bg-canvas px-4";
const chipOn = "border-fg bg-fg text-canvas pl-4 pr-2.5";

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

  // Applied filters come first, each removable. Quick chips that are not on follow as suggestions.
  const applied: { key: ListFilterKey; label: string }[] = [];
  if (filters.type) {
    applied.push({
      key: "type",
      label: JOB_TYPE_LABELS[filters.type as JobTypeValue] ?? filters.type,
    });
  }
  if (filters.category) {
    applied.push({
      key: "category",
      label: categories.find((c) => c.slug === filters.category)?.name ?? filters.category,
    });
  }
  if (filters.workMode) {
    applied.push({
      key: "workMode",
      label: WORK_MODE_LABELS[filters.workMode as WorkModeValue] ?? filters.workMode,
    });
  }
  if (filters.experience) {
    applied.push({
      key: "experience",
      label:
        filters.experience === QUICK_FRESHER
          ? "Freshers"
          : (EXPERIENCE_LABELS[filters.experience as ExperienceBand] ?? filters.experience),
    });
  }
  if (filters.minSalary) {
    applied.push({ key: "minSalary", label: `${formatLpa(Number(filters.minSalary))}+` });
  }
  const suggestions = quick.filter(({ key }) => !filters[key]);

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
            <Dropdown
              label="Location"
              value={location}
              onChange={(value) => navigate({ location: value || null })}
              options={[
                { value: "", label: "Anywhere" },
                { value: "Remote", label: "Remote" },
                ...locationOptions.map((c) => ({ value: c, label: c })),
              ]}
              chevron="none"
              align="right"
              triggerClassName="bg-canvas text-fg max-w-[9.5rem] rounded-xl px-3.5 py-2.5 text-[15px] font-semibold"
            />
          </div>
        </form>

        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          aria-label={badge ? `Filters, ${badge} applied` : "Filters"}
          className={`bg-surface text-fg hover:bg-canvas focus-visible:ring-accent-soft relative grid w-[3.75rem] shrink-0 place-items-center rounded-2xl border transition-colors focus:outline-none focus-visible:ring-[3px] lg:hidden ${
            badge > 0 ? "border-fg" : "border-line"
          }`}
        >
          <ListFilter size={20} aria-hidden />
          {badge > 0 && (
            <span className="bg-accent absolute -top-1.5 -right-1.5 grid h-5 min-w-5 place-items-center rounded-full px-1 text-xs font-bold text-white">
              {badge}
            </span>
          )}
        </button>
      </div>

      <ul
        aria-label="Filters"
        className="-mx-4 mt-4 flex [scrollbar-width:none] gap-2 overflow-x-auto [mask-image:linear-gradient(to_right,black_calc(100%-2rem),transparent)] px-4 pb-1 empty:hidden md:mx-0 md:[mask-image:none] md:px-0 lg:flex-wrap [&::-webkit-scrollbar]:hidden"
      >
        {applied.map(({ key, label }) => (
          <li key={key} className="shrink-0">
            <button
              type="button"
              onClick={() => navigate({ [key]: null })}
              aria-label={`Remove filter ${label}`}
              className={`${chipBase} ${chipOn}`}
            >
              {label}
              <span className="bg-canvas/20 grid h-5 w-5 place-items-center rounded-full">
                <X size={13} strokeWidth={2.5} aria-hidden />
              </span>
            </button>
          </li>
        ))}
        {suggestions.map(({ label, key, value }) => (
          <li key={key} className="shrink-0 lg:hidden">
            <button
              type="button"
              onClick={() => navigate({ [key]: value })}
              className={`${chipBase} ${chipOff}`}
            >
              {label}
            </button>
          </li>
        ))}
        {applied.length >= 2 && (
          <li className="shrink-0">
            <button
              type="button"
              onClick={() =>
                navigate({
                  type: null,
                  category: null,
                  workMode: null,
                  experience: null,
                  minSalary: null,
                })
              }
              className="text-accent h-10 rounded-full px-3 text-[15px] font-semibold whitespace-nowrap focus:outline-none focus-visible:underline"
            >
              Clear all
            </button>
          </li>
        )}
        <li aria-hidden className="w-4 shrink-0" />
      </ul>

      <FilterSheet open={sheetOpen} onClose={() => setSheetOpen(false)} categories={categories} />
    </div>
  );
}
