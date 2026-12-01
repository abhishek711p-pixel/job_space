"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowUpDown, Briefcase, Calendar, FolderKanban, MapPin, RotateCcw } from "lucide-react";
import Link from "@/components/ui/Link";
import Dropdown from "@/components/ui/Dropdown";
import DebouncedSearchInput from "@/components/admin/DebouncedSearchInput";
import type { JobStatusValue, JobTypeValue, WorkModeValue } from "@/lib/constants";
import type { AdminJobDateRange, AdminJobSort } from "@/lib/services/admin-jobs";

const STATUS_TABS: { label: string; value?: JobStatusValue }[] = [
  { label: "All", value: undefined },
  { label: "Published", value: "PUBLISHED" },
  { label: "Closed", value: "CLOSED" },
  { label: "Draft", value: "DRAFT" },
];

const WORK_MODE_OPTIONS: { value: string; label: string }[] = [
  { value: "", label: "All work modes" },
  { value: "ON_SITE", label: "On-site" },
  { value: "HYBRID", label: "Hybrid" },
  { value: "REMOTE", label: "Remote" },
];

const JOB_TYPE_OPTIONS: { value: string; label: string }[] = [
  { value: "", label: "All job types" },
  { value: "FULL_TIME", label: "Full-time" },
  { value: "PART_TIME", label: "Part-time" },
  { value: "INTERNSHIP", label: "Internship" },
  { value: "CONTRACT", label: "Contract" },
];

const DATE_OPTIONS: { value: AdminJobDateRange; label: string }[] = [
  { value: "all", label: "Any date" },
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "90d", label: "Last 90 days" },
];

const SORT_OPTIONS: { value: AdminJobSort; label: string }[] = [
  { value: "updated_desc", label: "Recently updated" },
  { value: "created_desc", label: "Newest created" },
  { value: "applicants_desc", label: "Most applicants" },
  { value: "title_asc", label: "Title (A to Z)" },
];

export default function AdminJobsToolbar({
  status,
  category,
  workMode,
  type,
  dateRange,
  sort,
  search,
  categories,
}: {
  status?: JobStatusValue;
  category?: string;
  workMode?: WorkModeValue;
  type?: JobTypeValue;
  dateRange: AdminJobDateRange;
  sort: AdminJobSort;
  search?: string;
  categories: { slug: string; name: string }[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function setParam(patch: Record<string, string | null>) {
    const sp = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (!v) sp.delete(k);
      else sp.set(k, v);
    }
    sp.delete("cursor");
    sp.delete("dir");
    sp.delete("saved");
    const qs = sp.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  function statusHref(nextStatus?: JobStatusValue) {
    const sp = new URLSearchParams(searchParams.toString());
    if (nextStatus) sp.set("status", nextStatus);
    else sp.delete("status");
    sp.delete("cursor");
    sp.delete("dir");
    sp.delete("saved");
    const qs = sp.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  }

  const categoryOptions = [
    { value: "", label: "All categories" },
    ...categories.map((c) => ({ value: c.slug, label: c.name })),
  ];

  const hasFilters = Boolean(
    status ||
    category ||
    workMode ||
    type ||
    dateRange !== "all" ||
    sort !== "updated_desc" ||
    search,
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <nav aria-label="Filter by status" className="flex flex-wrap gap-1.5">
          {STATUS_TABS.map((t) => {
            const active = status === t.value;
            return (
              <Link
                key={t.label}
                href={statusHref(t.value)}
                aria-current={active ? "page" : undefined}
                className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                  active ? "bg-fg text-canvas" : "border-line text-fg hover:bg-surface border"
                }`}
              >
                {t.label}
              </Link>
            );
          })}
        </nav>

        <DebouncedSearchInput
          param="search"
          initialValue={search ?? ""}
          placeholder="Search title, company, city, skill..."
          label="Search jobs"
          className="w-full lg:w-72"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Dropdown
          label="Filter by category"
          value={category ?? ""}
          options={categoryOptions}
          icon={FolderKanban}
          onChange={(v) => setParam({ category: v || null })}
          triggerClassName="border-line bg-surface text-fg hover:bg-canvas h-10 rounded-xl border px-3 text-sm font-medium"
        />

        <Dropdown
          label="Filter by work mode"
          value={workMode ?? ""}
          options={WORK_MODE_OPTIONS}
          icon={MapPin}
          onChange={(v) => setParam({ workMode: v || null })}
          triggerClassName="border-line bg-surface text-fg hover:bg-canvas h-10 rounded-xl border px-3 text-sm font-medium"
        />

        <Dropdown
          label="Filter by job type"
          value={type ?? ""}
          options={JOB_TYPE_OPTIONS}
          icon={Briefcase}
          onChange={(v) => setParam({ type: v || null })}
          triggerClassName="border-line bg-surface text-fg hover:bg-canvas h-10 rounded-xl border px-3 text-sm font-medium"
        />

        <Dropdown
          label="Filter by date"
          value={dateRange}
          options={DATE_OPTIONS}
          icon={Calendar}
          onChange={(v) => setParam({ dateRange: v === "all" ? null : v })}
          triggerClassName="border-line bg-surface text-fg hover:bg-canvas h-10 rounded-xl border px-3 text-sm font-medium"
        />

        <Dropdown
          label="Sort jobs"
          value={sort}
          options={SORT_OPTIONS}
          icon={ArrowUpDown}
          align="right"
          onChange={(v) => setParam({ sort: v === "updated_desc" ? null : v })}
          triggerClassName="border-line bg-surface text-fg hover:bg-canvas h-10 rounded-xl border px-3 text-sm font-medium"
        />

        {hasFilters && (
          <Link
            href="/admin/jobs"
            className="text-subtle hover:text-fg inline-flex items-center gap-1 rounded-xl px-2.5 py-2 text-xs font-medium"
          >
            <RotateCcw size={13} aria-hidden />
            Reset
          </Link>
        )}
      </div>
    </div>
  );
}
