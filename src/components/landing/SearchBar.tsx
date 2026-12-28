"use client";

import { jobPath } from "@/lib/jobs/paths";
import Form from "next/form";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { FormEvent, KeyboardEvent as ReactKeyboardEvent } from "react";
import { Briefcase, Clock, MapPin, Search } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { EXPERIENCE_BANDS, EXPERIENCE_LABELS, JOB_TYPES, JOB_TYPE_LABELS } from "@/lib/constants";
import { locationMenu } from "@/lib/jobs/locations";
import Dropdown from "@/components/ui/Dropdown";
import CityInput from "@/components/ui/CityInput";
import { TopJobResults, useTopJobSearch } from "@/components/landing/TopJobResults";

type Option = { value: string; label: string };

const experienceOptions: Option[] = [
  { value: "", label: "Any experience" },
  ...EXPERIENCE_BANDS.map((v) => ({ value: v, label: EXPERIENCE_LABELS[v] })),
];

const typeOptions: Option[] = [
  { value: "", label: "Any job type" },
  ...JOB_TYPES.map((v) => ({ value: v, label: JOB_TYPE_LABELS[v] })),
];

function FilterSelect({
  name,
  label,
  icon,
  value,
  onChange,
  options,
  triggerClassName = "border-line bg-surface text-fg hover:bg-canvas rounded-xl border px-3.5 py-2 text-[15px] font-medium",
}: {
  triggerClassName?: string;
  name: string;
  label: string;
  icon?: LucideIcon;
  value: string;
  onChange: (v: string) => void;
  options: Option[];
}) {
  return (
    <Dropdown
      name={name}
      label={label}
      icon={icon}
      value={value}
      onChange={onChange}
      options={options}
      triggerClassName={triggerClassName}
    />
  );
}

type Props = {
  initialCount: number;
  cities: string[];
  variant?: "compact" | "card";
};

export default function SearchBar({ initialCount, cities, variant = "compact" }: Props) {
  const [search, setSearch] = useState("");
  const [location, setLocation] = useState("");
  const [experience, setExperience] = useState("");
  const [type, setType] = useState("");
  const [liveCount, setLiveCount] = useState<{ total: number; capped: boolean } | null>(null);
  const desktopInput = useRef<HTMLInputElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const panelId = `top-jobs-${useId().replace(/:/g, "")}`;
  const [panelOpen, setPanelOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const params = { q: search, location, experience, type };
  const { state: topState, runNow } = useTopJobSearch(params, panelOpen);
  const topJobs = topState.status === "done" ? topState.result.data : [];
  const cityOptions = useMemo(
    () =>
      locationMenu(cities)
        .slice(1)
        .map((o) => o.value),
    [cities],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        desktopInput.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!panelOpen) return;
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setPanelOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [panelOpen]);

  const onSearchChange = (value: string) => {
    setSearch(value);
    setActiveIndex(-1);
    setPanelOpen(value.trim().length > 0);
  };

  // Enter or the Search button shows the top 5 here. With nothing typed it
  // keeps the old behaviour and opens the full /jobs list.
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    if (!search.trim()) return;
    e.preventDefault();
    setPanelOpen(true);
    runNow();
  };

  const onSearchKeyDown = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      setPanelOpen(false);
      setActiveIndex(-1);
      return;
    }
    if (!panelOpen || topJobs.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % topJobs.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => (i <= 0 ? topJobs.length - 1 : i - 1));
    } else if (e.key === "Enter" && activeIndex >= 0 && topJobs[activeIndex]) {
      e.preventDefault();
      router.push(jobPath(topJobs[activeIndex]));
    }
  };

  // Each form (phone and desktop) has its own panel, so ids stay unique on the page.
  const comboboxProps = (form: "m" | "d") => ({
    role: "combobox" as const,
    "aria-expanded": panelOpen && topState.status !== "idle",
    "aria-controls": `${panelId}-${form}`,
    "aria-autocomplete": "list" as const,
    "aria-activedescendant": activeIndex >= 0 ? `${panelId}-${form}-${activeIndex}` : undefined,
    onFocus: () => {
      if (search.trim()) setPanelOpen(true);
    },
    onKeyDown: onSearchKeyDown,
  });

  const panel = (form: "m" | "d") =>
    panelOpen ? (
      <TopJobResults
        id={`${panelId}-${form}`}
        state={topState}
        params={params}
        activeIndex={activeIndex}
        onRetry={runNow}
        onHover={setActiveIndex}
      />
    ) : null;

  const hasFilters = Boolean(search.trim() || location.trim() || experience || type);

  useEffect(() => {
    if (!hasFilters) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      const params = new URLSearchParams({ countOnly: "1" });
      if (search.trim()) params.set("search", search.trim());
      if (location.trim()) params.set("location", location.trim());
      if (experience) params.set("experience", experience);
      if (type) params.set("type", type);
      try {
        const res = await fetch(`/api/jobs?${params.toString()}`, { signal: controller.signal });
        if (!res.ok) return;
        const json: { pagination: { total: number; totalIsCapped?: boolean } } = await res.json();
        setLiveCount({
          total: json.pagination.total,
          capped: Boolean(json.pagination.totalIsCapped),
        });
      } catch {}
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [hasFilters, search, location, experience, type]);

  const count =
    hasFilters && liveCount
      ? `${liveCount.total.toLocaleString("en-IN")}${liveCount.capped ? "+" : ""}`
      : initialCount.toLocaleString("en-IN");

  return (
    <div ref={rootRef}>
      {variant === "compact" ? (
        <Form action="/jobs" role="search" className="md:hidden" onSubmit={onSubmit}>
          <div className="border-line bg-surface shadow-search-sm relative flex items-center gap-2 rounded-2xl border p-2 pl-4">
            <Search size={20} className="text-subtle shrink-0" aria-hidden />
            <label htmlFor="search-mobile" className="sr-only">
              Role, skill or company
            </label>
            <input
              id="search-mobile"
              name="search"
              type="search"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              {...comboboxProps("m")}
              placeholder="Role, skill or company"
              enterKeyHint="search"
              autoComplete="off"
              className="text-fg placeholder:text-muted min-w-0 flex-1 bg-transparent py-2 text-[16px] text-ellipsis focus:outline-none"
            />
            <div className="shrink-0">
              <Dropdown
                name="location"
                label="Location"
                value={location}
                onChange={setLocation}
                options={locationMenu(cities, location)}
                icon={MapPin}
                iconClassName="text-fg"
                chevron="none"
                align="right"
                triggerClassName="bg-canvas text-fg max-w-[8rem] rounded-xl px-2.5 py-2.5 text-[15px] font-semibold min-[360px]:max-w-[10rem] min-[360px]:px-3.5"
              />
            </div>
            <button type="submit" className="sr-only">
              Search jobs
            </button>
            {panel("m")}
          </div>
        </Form>
      ) : (
        <Form action="/jobs" role="search" className="md:hidden" onSubmit={onSubmit}>
          <div className="border-line bg-surface shadow-search-sm rounded-3xl border p-2">
            <div className="relative flex items-center gap-3 px-3 py-2">
              <Search size={20} className="text-subtle shrink-0" aria-hidden />
              <div className="min-w-0 flex-1">
                <label htmlFor="search-card" className="text-subtle block text-[13px] font-medium">
                  What
                </label>
                <input
                  id="search-card"
                  name="search"
                  type="search"
                  value={search}
                  onChange={(e) => onSearchChange(e.target.value)}
                  {...comboboxProps("m")}
                  placeholder="Role, skill or company"
                  enterKeyHint="search"
                  autoComplete="off"
                  className="text-fg placeholder:text-muted w-full bg-transparent text-[16px] focus:outline-none"
                />
              </div>
              {panel("m")}
            </div>
            <div className="bg-line mx-3 h-px" aria-hidden />
            <div className="flex items-center gap-3 px-3 py-2">
              <MapPin size={20} className="text-subtle shrink-0" aria-hidden />
              <div className="min-w-0 flex-1">
                <label
                  htmlFor="location-card"
                  className="text-subtle block text-[13px] font-medium"
                >
                  Where
                </label>
                <CityInput
                  id="location-card"
                  name="location"
                  value={location}
                  onChange={setLocation}
                  options={cityOptions}
                  placeholder="Any city or remote"
                  className="text-fg placeholder:text-muted w-full bg-transparent text-[16px] focus:outline-none"
                />
              </div>
            </div>
            <button
              type="submit"
              className="bg-accent shadow-accent focus-visible:ring-fg mt-1 w-full rounded-2xl py-3.5 text-[16px] font-semibold text-white transition hover:brightness-95 focus:outline-none focus-visible:ring-2"
            >
              Search jobs
            </button>
            <div className="border-line mt-2 flex flex-wrap items-center gap-2 border-t px-1 pt-2.5 pb-1">
              <FilterSelect
                name="experience"
                label="Experience"
                value={experience}
                onChange={setExperience}
                options={experienceOptions}
                triggerClassName="border-line bg-surface text-fg hover:bg-canvas rounded-xl border px-2.5 py-2 text-[14px] font-medium"
              />
              <FilterSelect
                name="type"
                label="Job type"
                value={type}
                onChange={setType}
                options={typeOptions}
                triggerClassName="border-line bg-surface text-fg hover:bg-canvas rounded-xl border px-2.5 py-2 text-[14px] font-medium"
              />
              <p
                className="text-subtle flex w-full items-center gap-2 px-1 pt-1 text-[15px]"
                aria-live="polite"
              >
                <span className="bg-success h-2 w-2 rounded-full" aria-hidden />
                <span className="text-fg font-bold">{count}</span> jobs match
              </p>
            </div>
          </div>
        </Form>
      )}

      <Form action="/jobs" role="search" className="hidden md:block" onSubmit={onSubmit}>
        <div className="border-line bg-surface shadow-search rounded-3xl border p-3">
          <div className="relative flex items-center gap-2">
            <div className="flex flex-1 items-center gap-4 px-4 py-2">
              <Search size={22} className="text-subtle shrink-0" aria-hidden />
              <div className="min-w-0 flex-1">
                <label htmlFor="search-desktop" className="text-subtle block text-sm font-medium">
                  What
                </label>
                <input
                  ref={desktopInput}
                  id="search-desktop"
                  name="search"
                  type="search"
                  value={search}
                  onChange={(e) => onSearchChange(e.target.value)}
                  {...comboboxProps("d")}
                  placeholder="Role, skill or company"
                  autoComplete="off"
                  className="text-fg placeholder:text-muted w-full bg-transparent text-lg focus:outline-none"
                />
              </div>
            </div>

            <div className="bg-line h-12 w-px" aria-hidden />

            <div className="flex flex-1 items-center gap-4 px-4 py-2">
              <MapPin size={22} className="text-subtle shrink-0" aria-hidden />
              <div className="min-w-0 flex-1">
                <label htmlFor="location-desktop" className="text-subtle block text-sm font-medium">
                  Where
                </label>
                <CityInput
                  id="location-desktop"
                  name="location"
                  value={location}
                  onChange={setLocation}
                  options={cityOptions}
                  placeholder="Any city or remote"
                  className="text-fg placeholder:text-muted w-full bg-transparent text-lg focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              className="bg-accent shadow-accent focus-visible:ring-fg shrink-0 rounded-2xl px-8 py-4 text-lg font-semibold text-white transition hover:brightness-95 focus:outline-none focus-visible:ring-2"
            >
              Search jobs
            </button>
            {panel("d")}
          </div>

          <div className="border-line mt-2 flex items-center gap-3 border-t px-2 pt-3">
            <FilterSelect
              name="experience"
              label="Experience"
              icon={Briefcase}
              value={experience}
              onChange={setExperience}
              options={experienceOptions}
            />
            <FilterSelect
              name="type"
              label="Job type"
              icon={Clock}
              value={type}
              onChange={setType}
              options={typeOptions}
            />
            <p
              className="text-subtle ml-auto flex items-center gap-2 text-[15px]"
              aria-live="polite"
            >
              <span className="bg-success h-2 w-2 rounded-full" aria-hidden />
              <span className="text-fg font-bold">{count}</span> jobs match
            </p>
          </div>
        </div>
      </Form>
    </div>
  );
}
