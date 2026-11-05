"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, SearchX } from "lucide-react";
import JobCard from "@/components/jobs/JobCard";
import { useJobsNav } from "@/components/jobs/list/JobsNav";
import { JOB_SORT_LABELS, type JobSortValue } from "@/lib/constants";
import type { JobCardData } from "@/lib/jobs/card";
import {
  countLabel,
  filtersQuery,
  hasAnyFilter,
  LIST_PAGE_SIZE,
  type JobListPagination,
} from "@/lib/jobs/list-params";
import { MAX_PAGE } from "@/lib/pagination";

type ListResult = { data: JobCardData[]; pagination: JobListPagination };

type Snapshot = {
  items: JobCardData[];
  page: number;
  cursor: string | null;
  hasMore: boolean;
  scrollY: number;
};

/**
 * Lists the user already scrolled, per filter set. Lives in memory for the tab,
 * so opening a job and pressing Back returns to the same spot with the same
 * jobs loaded, instead of page one at the top.
 */
const snapshots = new Map<string, Snapshot>();
const MAX_SNAPSHOTS = 10;
let cameBack = false;
if (typeof window !== "undefined") {
  window.addEventListener("popstate", () => {
    cameBack = true;
  });
}

function remember(key: string, snap: Snapshot) {
  snapshots.delete(key);
  snapshots.set(key, snap);
  if (snapshots.size > MAX_SNAPSHOTS) snapshots.delete(snapshots.keys().next().value as string);
}

type Props = { initial: ListResult; queryKey: string };

export default function JobsList({ initial, queryKey }: Props) {
  const { filters, navigate, isPending } = useJobsNav();

  const [state, setState] = useState<Omit<Snapshot, "scrollY">>(() => {
    const snap = cameBack ? snapshots.get(queryKey) : undefined;
    if (snap && snap.items.length > initial.data.length) {
      return { items: snap.items, page: snap.page, cursor: snap.cursor, hasMore: snap.hasMore };
    }
    return {
      items: initial.data,
      page: 1,
      cursor: initial.pagination.nextCursor,
      hasMore: initial.pagination.hasMore,
    };
  });
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const loadingRef = useRef(false);
  const sentinelRef = useRef<HTMLDivElement>(null);

  // Back from a job: put the scroll where it was.
  useEffect(() => {
    const snap = cameBack ? snapshots.get(queryKey) : undefined;
    cameBack = false;
    if (!snap) return;
    const y = snap.scrollY;
    requestAnimationFrame(() => requestAnimationFrame(() => window.scrollTo(0, y)));
  }, [queryKey]);

  useEffect(() => {
    const prev = snapshots.get(queryKey);
    remember(queryKey, { ...state, scrollY: prev?.scrollY ?? 0 });
  }, [queryKey, state]);

  const loadMore = useCallback(async () => {
    if (loadingRef.current || !state.hasMore) return;
    if (!state.cursor && state.page >= MAX_PAGE) return;
    loadingRef.current = true;
    setStatus("loading");

    const params = new URLSearchParams(filtersQuery(filters));
    params.set("limit", String(LIST_PAGE_SIZE));
    if (state.cursor) params.set("cursor", state.cursor);
    else params.set("page", String(state.page + 1));

    try {
      const res = await fetch(`/api/jobs?${params.toString()}`);
      if (!res.ok) throw new Error(String(res.status));
      const json: ListResult = await res.json();
      setState((s) => {
        const seen = new Set(s.items.map((j) => j.id));
        return {
          items: [...s.items, ...json.data.filter((j) => !seen.has(j.id))],
          page: s.page + 1,
          cursor: json.pagination.nextCursor,
          hasMore:
            json.pagination.hasMore &&
            (json.pagination.nextCursor != null || s.page + 1 < MAX_PAGE),
        };
      });
      setStatus("idle");
    } catch {
      setStatus("error");
    } finally {
      loadingRef.current = false;
    }
  }, [filters, state.cursor, state.hasMore, state.page]);

  // Load the next page a little before the user reaches the end.
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !state.hasMore || status === "error") return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) void loadMore();
      },
      { rootMargin: "600px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [loadMore, state.hasMore, status]);

  const { total, totalIsCapped } = initial.pagination;
  const sort: JobSortValue =
    (filters.sort as JobSortValue) ?? (filters.search ? "relevance" : "recent");
  const sortOptions: JobSortValue[] = [
    ...(filters.search ? (["relevance"] as const) : []),
    "recent",
    "oldest",
    "salary_desc",
    "salary_asc",
  ];

  if (state.items.length === 0) {
    const filtered = hasAnyFilter(filters);
    return (
      <div className="border-line bg-surface mt-6 rounded-2xl border p-6 text-center">
        <span className="bg-accent-soft text-accent mx-auto grid h-12 w-12 place-items-center rounded-xl">
          <SearchX size={22} aria-hidden />
        </span>
        <p className="text-fg mt-3 text-[17px] font-semibold">
          {filtered ? "No jobs found" : "No jobs yet"}
        </p>
        <p className="text-subtle mt-1 text-[15px] leading-relaxed">
          {filtered
            ? "Try changing your search or filters."
            : "Verified companies are adding jobs. Set an alert and we'll tell you first."}
        </p>
        {filtered ? (
          <Link
            href="/jobs"
            replace
            className="bg-fg text-canvas mt-4 block rounded-xl py-3 text-[15px] font-semibold"
          >
            Clear all filters
          </Link>
        ) : (
          <Link
            href="/signin?next=/alerts"
            className="bg-fg text-canvas mt-4 block rounded-xl py-3 text-[15px] font-semibold"
          >
            Get job alerts
          </Link>
        )}
      </div>
    );
  }

  return (
    <section
      aria-label="Job results"
      aria-busy={isPending}
      className={`transition-opacity ${isPending ? "opacity-60" : ""}`}
    >
      <div className="mt-5 flex items-center justify-between">
        <p className="text-subtle text-[17px]" aria-live="polite">
          {countLabel(total, totalIsCapped)}
        </p>
        <div className="relative flex items-center">
          <label htmlFor="jobs-sort" className="sr-only">
            Sort by
          </label>
          <ChevronDown
            size={16}
            aria-hidden
            className="text-fg pointer-events-none absolute left-0"
          />
          <select
            id="jobs-sort"
            value={sort}
            onChange={(e) => {
              const value = e.target.value;
              const isDefault = value === (filters.search ? "relevance" : "recent");
              navigate({ sort: isDefault ? null : value });
            }}
            className="text-fg cursor-pointer appearance-none bg-transparent py-1 pl-6 text-[17px] font-semibold focus:outline-none focus-visible:underline"
          >
            {sortOptions.map((value) => (
              <option key={value} value={value}>
                {JOB_SORT_LABELS[value]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <ul
        className="mt-4 flex flex-col gap-4"
        onClickCapture={(e) => {
          if ((e.target as HTMLElement).closest("a")) {
            const snap = snapshots.get(queryKey);
            if (snap) snap.scrollY = window.scrollY;
          }
        }}
      >
        {state.items.map((job) => (
          <li key={job.id}>
            <JobCard job={job} />
          </li>
        ))}
      </ul>

      <div ref={sentinelRef} className="h-px" aria-hidden />

      <div className="mt-6 text-center">
        {status === "loading" && (
          <p className="text-subtle text-[15px]" role="status">
            Loading more jobs…
          </p>
        )}
        {status === "error" && (
          <button
            type="button"
            onClick={() => void loadMore()}
            className="border-line text-fg rounded-xl border px-5 py-3 text-[15px] font-semibold"
          >
            Couldn&apos;t load more. Try again
          </button>
        )}
        {status === "idle" && state.hasMore && (
          <button
            type="button"
            onClick={() => void loadMore()}
            className="border-line text-fg rounded-xl border px-5 py-3 text-[15px] font-semibold"
          >
            Load more jobs
          </button>
        )}
        {!state.hasMore && state.items.length > LIST_PAGE_SIZE / 2 && (
          <p className="text-subtle text-[15px]">
            You&apos;ve seen all {countLabel(state.items.length, false)}.
          </p>
        )}
      </div>
    </section>
  );
}
