"use client";

import Form from "next/form";
import { useEffect, useRef, useState } from "react";
import { Briefcase, ChevronDown, Clock, MapPin, Search } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { EXPERIENCE_BANDS, EXPERIENCE_LABELS, JOB_TYPES, JOB_TYPE_LABELS } from "@/lib/constants";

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
  id,
  name,
  label,
  icon: Icon,
  value,
  onChange,
  options,
}: {
  id: string;
  name: string;
  label: string;
  icon: LucideIcon;
  value: string;
  onChange: (v: string) => void;
  options: Option[];
}) {
  return (
    <div className="relative">
      <Icon size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-subtle" aria-hidden />
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <select
        id={id}
        name={name}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="appearance-none rounded-xl border border-line bg-surface py-2.5 pl-9 pr-9 text-[15px] font-medium text-fg transition-colors hover:bg-canvas focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-subtle" aria-hidden />
    </div>
  );
}

type Props = { initialCount: number; cities: string[] };

export default function SearchBar({ initialCount, cities }: Props) {
  const [search, setSearch] = useState("");
  const [location, setLocation] = useState("");
  const [experience, setExperience] = useState("");
  const [type, setType] = useState("");
  const [liveCount, setLiveCount] = useState<number | null>(null);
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
        const json: { pagination: { total: number } } = await res.json();
        setLiveCount(json.pagination.total);
      } catch {
        // request cancelled or network error; keep last count
      }
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [hasFilters, search, location, experience, type]);

  const count = hasFilters ? (liveCount ?? initialCount) : initialCount;

  return (
    <>
      {/* Mobile */}
      <Form action="/jobs" role="search" className="md:hidden">
        <div className="flex items-center gap-2 rounded-2xl border border-line bg-surface p-2 pl-4 shadow-[0_2px_12px_rgba(22,25,28,0.06)]">
          <Search size={20} className="shrink-0 text-subtle" aria-hidden />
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
            className="min-w-0 flex-1 bg-transparent py-2 text-[16px] text-fg placeholder:text-muted focus:outline-none"
          />
          <div className="relative shrink-0">
            <MapPin size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg" aria-hidden />
            <label htmlFor="location-mobile" className="sr-only">
              Location
            </label>
            <select
              id="location-mobile"
              name="location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="appearance-none rounded-xl bg-canvas py-2.5 pl-8 pr-3 text-[15px] font-semibold text-fg focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <option value="">Anywhere</option>
              <option value="Remote">Remote</option>
              {cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className="sr-only">
            Search jobs
          </button>
        </div>
      </Form>

      {/* Desktop */}
      <Form action="/jobs" role="search" className="hidden md:block">
        <div className="rounded-3xl border border-line bg-surface p-3 shadow-[0_8px_30px_rgba(22,25,28,0.08)]">
          <div className="flex items-center gap-2">
            <div className="flex flex-1 items-center gap-4 px-4 py-2">
              <Search size={22} className="shrink-0 text-subtle" aria-hidden />
              <div className="min-w-0 flex-1">
                <label htmlFor="search-desktop" className="block text-sm font-medium text-subtle">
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
                  className="w-full bg-transparent text-lg text-fg placeholder:text-muted focus:outline-none"
                />
              </div>
              <kbd className="hidden rounded-md border border-line bg-canvas px-2 py-1 text-xs font-semibold text-subtle lg:inline-block">
                ⌘K
              </kbd>
            </div>

            <div className="h-12 w-px bg-line" aria-hidden />

            <div className="flex flex-1 items-center gap-4 px-4 py-2">
              <MapPin size={22} className="shrink-0 text-subtle" aria-hidden />
              <div className="min-w-0 flex-1">
                <label htmlFor="location-desktop" className="block text-sm font-medium text-subtle">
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
                  className="w-full bg-transparent text-lg text-fg placeholder:text-muted focus:outline-none"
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
              className="shrink-0 rounded-2xl bg-accent px-8 py-4 text-lg font-semibold text-white shadow-[0_8px_20px_rgba(217,115,90,0.35)] transition hover:brightness-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-fg"
            >
              Search jobs
            </button>
          </div>

          <div className="mt-2 flex items-center gap-3 border-t border-line px-2 pt-3">
            <FilterSelect
              id="experience-desktop"
              name="experience"
              label="Experience"
              icon={Briefcase}
              value={experience}
              onChange={setExperience}
              options={experienceOptions}
            />
            <FilterSelect
              id="type-desktop"
              name="type"
              label="Job type"
              icon={Clock}
              value={type}
              onChange={setType}
              options={typeOptions}
            />
            <p className="ml-auto flex items-center gap-2 text-[15px] text-subtle" aria-live="polite">
              <span className="h-2 w-2 rounded-full bg-success" aria-hidden />
              <span className="font-bold text-fg">{count}</span> jobs match
            </p>
          </div>
        </div>
      </Form>
    </>
  );
}