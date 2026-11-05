"use client";

import Form from "next/form";
import { useEffect, useMemo, useRef, useState } from "react";
import { Briefcase, ChevronDown, Clock, MapPin, Search } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cities, experienceOptions, filterJobs, jobTypeOptions } from "@/lib/data/jobs";

type Option = { value: string; label: string };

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

export default function SearchBar() {
  const [q, setQ] = useState("");
  const [location, setLocation] = useState("");
  const [experience, setExperience] = useState("");
  const [type, setType] = useState("");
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

  const count = useMemo(
    () => filterJobs({ q, location, experience, type }).length,
    [q, location, experience, type]
  );

  return (
    <>
      {/* Mobile */}
      <Form action="/jobs" role="search" className="md:hidden">
        <div className="flex items-center gap-2 rounded-2xl border border-line bg-surface p-2 pl-4 shadow-[0_2px_12px_rgba(22,25,28,0.06)]">
          <Search size={20} className="shrink-0 text-subtle" aria-hidden />
          <label htmlFor="q-mobile" className="sr-only">
            Role, skill or company
          </label>
          <input
            id="q-mobile"
            name="q"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Role, skill or company"
            enterKeyHint="search"
            autoComplete="off"
            className="min-w-0 flex-1 bg-transparent py-2 text-[16px] text-fg placeholder:text-muted focus:outline-none"
          />
          <div className="relative shrink-0">
            <MapPin size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg" aria-hidden />
            <label htmlFor="loc-mobile" className="sr-only">
              Location
            </label>
            <select
              id="loc-mobile"
              name="location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="appearance-none rounded-xl bg-canvas py-2.5 pl-8 pr-3 text-[15px] font-semibold text-fg focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <option value="">Anywhere</option>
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
                <label htmlFor="q-desktop" className="block text-sm font-medium text-subtle">
                  What
                </label>
                <input
                  ref={desktopInput}
                  id="q-desktop"
                  name="q"
                  type="search"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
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
                <label htmlFor="loc-desktop" className="block text-sm font-medium text-subtle">
                  Where
                </label>
                <input
                  id="loc-desktop"
                  name="location"
                  list="city-list"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Any city or remote"
                  autoComplete="off"
                  className="w-full bg-transparent text-lg text-fg placeholder:text-muted focus:outline-none"
                />
                <datalist id="city-list">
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
              id="exp-desktop"
              name="experience"
              label="Experience"
              icon={Briefcase}
              value={experience}
              onChange={setExperience}
              options={[{ value: "", label: "Any experience" }, ...experienceOptions]}
            />
            <FilterSelect
              id="type-desktop"
              name="type"
              label="Job type"
              icon={Clock}
              value={type}
              onChange={setType}
              options={[{ value: "", label: "Any job type" }, ...jobTypeOptions]}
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