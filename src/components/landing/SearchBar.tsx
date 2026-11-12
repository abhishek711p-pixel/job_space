"use client";

import Form from "next/form";
import { useEffect, useRef, useState } from "react";
import { Briefcase, Clock, MapPin, Search } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { EXPERIENCE_BANDS, EXPERIENCE_LABELS, JOB_TYPES, JOB_TYPE_LABELS } from "@/lib/constants";
import Dropdown from "@/components/ui/Dropdown";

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
  /** "card" shows the full What / Where / filters card on phones too. */
  variant?: "compact" | "card";
};

export default function SearchBar({ initialCount, cities, variant = "compact" }: Props) {
  const [search, setSearch] = useState("");
  const [location, setLocation] = useState("");
  const [experience, setExperience] = useState("");
  const [type, setType] = useState("");
  const [liveCount, setLiveCount] = useState<{ total: number; capped: boolean } | null>(null);
  const desktopInput = useRef<HTMLInputElement>(null);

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

  const hasFilters = Boolean(search.trim() || location.trim() || experience || type);

  useEffect(() => {
    if (!hasFilters) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      const params = new URLSearchParams({ limit: "1" });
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
      } catch {
        // request cancelled or network error; keep last count
      }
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
    <>
      {/* Mobile */}
      {variant === "compact" ? (
        <Form action="/jobs" role="search" className="md:hidden">
          <div className="border-line bg-surface shadow-search-sm flex items-center gap-2 rounded-2xl border p-2 pl-4">
            <Search size={20} className="text-subtle shrink-0" aria-hidden />
            <label htmlFor="search-mobile" className="sr-only">
              Role, skill or company
            </label>
            <input
              id="search-mobile"
              name="search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Role, skill or company"
              enterKeyHint="search"
              autoComplete="off"
              className="text-fg placeholder:text-muted min-w-0 flex-1 bg-transparent py-2 text-[16px] focus:outline-none"
            />
            <div className="shrink-0">
              <Dropdown
                name="location"
                label="Location"
                value={location}
                onChange={setLocation}
                options={[
                  { value: "", label: "Anywhere" },
                  { value: "Remote", label: "Remote" },
                  ...cities.map((c) => ({ value: c, label: c })),
                ]}
                icon={MapPin}
                iconClassName="text-fg"
                chevron="none"
                align="right"
                triggerClassName="bg-canvas text-fg max-w-[10rem] rounded-xl px-3.5 py-2.5 text-[15px] font-semibold"
              />
            </div>
            <button type="submit" className="sr-only">
              Search jobs
            </button>
          </div>
        </Form>
      ) : (
        <Form action="/jobs" role="search" className="md:hidden">
          <div className="border-line bg-surface shadow-search-sm rounded-3xl border p-2">
            <div className="flex items-center gap-3 px-3 py-2">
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
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Role, skill or company"
                  enterKeyHint="search"
                  autoComplete="off"
                  className="text-fg placeholder:text-muted w-full bg-transparent text-[16px] focus:outline-none"
                />
              </div>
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
                <input
                  id="location-card"
                  name="location"
                  list="city-list-card"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Any city or remote"
                  autoComplete="off"
                  className="text-fg placeholder:text-muted w-full bg-transparent text-[16px] focus:outline-none"
                />
                <datalist id="city-list-card">
                  <option value="Remote" />
                  {cities.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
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

      {/* Desktop */}
      <Form action="/jobs" role="search" className="hidden md:block">
        <div className="border-line bg-surface shadow-search rounded-3xl border p-3">
          <div className="flex items-center gap-2">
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
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Role, skill or company"
                  autoComplete="off"
                  className="text-fg placeholder:text-muted w-full bg-transparent text-lg focus:outline-none"
                />
              </div>
              <kbd className="border-line bg-canvas text-subtle hidden rounded-md border px-2 py-1 text-xs font-semibold lg:inline-block">
                ⌘K
              </kbd>
            </div>

            <div className="bg-line h-12 w-px" aria-hidden />

            <div className="flex flex-1 items-center gap-4 px-4 py-2">
              <MapPin size={22} className="text-subtle shrink-0" aria-hidden />
              <div className="min-w-0 flex-1">
                <label htmlFor="location-desktop" className="text-subtle block text-sm font-medium">
                  Where
                </label>
                <input
                  id="location-desktop"
                  name="location"
                  list="city-list"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Any city or remote"
                  autoComplete="off"
                  className="text-fg placeholder:text-muted w-full bg-transparent text-lg focus:outline-none"
                />
                <datalist id="city-list">
                  <option value="Remote" />
                  {cities.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>
            </div>

            <button
              type="submit"
              className="bg-accent shadow-accent focus-visible:ring-fg shrink-0 rounded-2xl px-8 py-4 text-lg font-semibold text-white transition hover:brightness-95 focus:outline-none focus-visible:ring-2"
            >
              Search jobs
            </button>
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
    </>
  );
}
