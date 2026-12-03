"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, Loader2, SearchX } from "lucide-react";
import Link from "@/components/ui/Link";
import CompanyLogo from "@/components/jobs/CompanyLogo";
import { buildJobCardView, type JobCardData } from "@/lib/jobs/card";

export type TopSearchParams = {
  q: string;
  location: string;
  experience: string;
  type: string;
};

type TopSearchResponse = {
  query: string;
  total: number;
  totalIsCapped: boolean;
  data: JobCardData[];
};

type Outcome = { key: string } & ({ ok: true; result: TopSearchResponse } | { ok: false });

export type TopSearchState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error" }
  | { status: "done"; result: TopSearchResponse };

const DEBOUNCE_MS = 250;

function paramsKey(p: TopSearchParams): string {
  const query = new URLSearchParams({ q: p.q.trim() });
  if (p.location.trim()) query.set("location", p.location.trim());
  if (p.experience) query.set("experience", p.experience);
  if (p.type) query.set("type", p.type);
  return query.toString();
}

/**
 * Asks /api/jobs/search for the 5 best jobs while the panel is open.
 * Typing waits 250 ms before asking; `runNow` (Enter or the Search button) asks
 * at once. Answers are kept per query, so going back to an earlier query is instant,
 * and a newer request cancels the one still in flight.
 */
export function useTopJobSearch(params: TopSearchParams, active: boolean) {
  const key = paramsKey(params);
  const hasQuery = params.q.trim().length > 0;
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [nonce, setNonce] = useState(0);
  const cache = useRef(new Map<string, TopSearchResponse>());
  const lastNonce = useRef(0);

  useEffect(() => {
    if (!active || !hasQuery) return;
    const cached = cache.current.get(key);
    const immediate = nonce !== lastNonce.current;
    lastNonce.current = nonce;
    const controller = new AbortController();
    const timer = setTimeout(
      async () => {
        if (cached) {
          setOutcome({ key, ok: true, result: cached });
          return;
        }
        try {
          const res = await fetch(`/api/jobs/search?${key}`, { signal: controller.signal });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const result: TopSearchResponse = await res.json();
          cache.current.set(key, result);
          setOutcome({ key, ok: true, result });
        } catch {
          if (!controller.signal.aborted) setOutcome({ key, ok: false });
        }
      },
      cached || immediate ? 0 : DEBOUNCE_MS,
    );
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [active, hasQuery, key, nonce]);

  let state: TopSearchState = { status: "idle" };
  if (active && hasQuery) {
    if (!outcome || outcome.key !== key) state = { status: "loading" };
    else state = outcome.ok ? { status: "done", result: outcome.result } : { status: "error" };
  }

  return {
    state,
    /** Search now, skipping the typing delay. Also retries after an error. */
    runNow: () => {
      cache.current.delete(key);
      setNonce((n) => n + 1);
    },
  };
}

export function seeAllHref(params: TopSearchParams): string {
  const query = new URLSearchParams({ search: params.q.trim() });
  if (params.location.trim()) query.set("location", params.location.trim());
  if (params.experience) query.set("experience", params.experience);
  if (params.type) query.set("type", params.type);
  return `/jobs?${query.toString()}`;
}

function payLabel(job: JobCardData): string {
  const view = buildJobCardView(job);
  if (!view.pay) return view.noPayLabel;
  return view.pay.unit ? `${view.pay.primary} ${view.pay.unit}` : view.pay.primary;
}

type PanelProps = {
  id: string;
  state: TopSearchState;
  params: TopSearchParams;
  activeIndex: number;
  onRetry: () => void;
  onHover: (index: number) => void;
};

/** The dropdown under the search box: loading, results, nothing found, or an error. */
export function TopJobResults({ id, state, params, activeIndex, onRetry, onHover }: PanelProps) {
  if (state.status === "idle") return null;
  const query = params.q.trim();

  return (
    <div
      id={id}
      className="border-line bg-surface absolute inset-x-0 top-full z-40 mt-2 overflow-hidden rounded-2xl border text-left shadow-lg"
    >
      <p className="sr-only" aria-live="polite">
        {state.status === "loading"
          ? "Searching"
          : state.status === "error"
            ? "Search failed"
            : `${state.result.data.length} of ${state.result.total} jobs shown`}
      </p>

      {state.status === "loading" && (
        <div className="text-subtle flex items-center gap-2.5 px-4 py-5 text-[15px]">
          <Loader2 size={18} className="animate-spin" aria-hidden />
          Searching jobs…
        </div>
      )}

      {state.status === "error" && (
        <div className="px-4 py-5 text-[15px]">
          <p className="text-fg font-medium">Search is not available right now.</p>
          <button
            type="button"
            onClick={onRetry}
            className="text-accent mt-1 font-semibold underline-offset-4 hover:underline"
          >
            Try again
          </button>
        </div>
      )}

      {state.status === "done" && state.result.data.length === 0 && (
        <div className="flex items-start gap-3 px-4 py-5">
          <SearchX size={20} className="text-subtle mt-0.5 shrink-0" aria-hidden />
          <div className="text-[15px]">
            <p className="text-fg font-medium">No jobs found for “{query}”</p>
            <p className="text-subtle mt-0.5">
              Try another role, skill or company, or{" "}
              <Link href="/jobs" className="text-fg font-medium underline underline-offset-4">
                browse all jobs
              </Link>
              .
            </p>
          </div>
        </div>
      )}

      {state.status === "done" && state.result.data.length > 0 && (
        <>
          <ul role="listbox" aria-label="Top matching jobs" className="divide-line divide-y">
            {state.result.data.map((job, i) => {
              const view = buildJobCardView(job);
              return (
                <li key={job.id} id={`${id}-${i}`} role="option" aria-selected={i === activeIndex}>
                  <Link
                    href={`/jobs/${job.id}`}
                    onMouseEnter={() => onHover(i)}
                    className={`flex items-start gap-3 px-4 py-3 transition-colors ${
                      i === activeIndex ? "bg-canvas" : "hover:bg-canvas"
                    }`}
                  >
                    <CompanyLogo
                      name={job.companyName}
                      color={job.logoColor}
                      logoUrl={job.logoUrl}
                      size={40}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="text-fg block truncate text-[15px] font-semibold">
                        {job.title}
                      </span>
                      <span className="text-subtle block truncate text-[14px]">
                        {job.companyName}
                      </span>
                      <span className="text-subtle block truncate text-[13px]">{view.meta}</span>
                    </span>
                    <span className="text-fg shrink-0 pt-0.5 text-[14px] font-semibold">
                      {payLabel(job)}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          {state.result.total > state.result.data.length && (
            <Link
              href={seeAllHref(params)}
              className="border-line text-accent hover:bg-canvas flex items-center justify-between border-t px-4 py-3 text-[15px] font-semibold"
            >
              See all {state.result.total.toLocaleString("en-IN")}
              {state.result.totalIsCapped ? "+" : ""} jobs for “{query}”
              <ArrowRight size={16} aria-hidden />
            </Link>
          )}
        </>
      )}
    </div>
  );
}
