"use client";

import { jobPath } from "@/lib/jobs/paths";
import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowRight, ArrowUp, CornerDownLeft, Loader2, SearchX } from "lucide-react";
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

/** The query's words where they start a word in `text`, in bold. */
function Highlight({ text, query }: { text: string; query: string }) {
  const words = query
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (words.length === 0) return <>{text}</>;
  const re = new RegExp(`(?<=^|[^\\p{L}\\p{N}])(${words.join("|")})`, "giu");
  const parts: React.ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(re)) {
    const at = m.index ?? 0;
    if (at > last) parts.push(text.slice(last, at));
    parts.push(
      <mark key={at} className="text-fg bg-transparent font-semibold">
        {m[0]}
      </mark>,
    );
    last = at + m[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <>{parts}</>;
}

/** The dropdown under the search box: loading, results, nothing found, or an error. */
export function TopJobResults({ id, state, params, activeIndex, onRetry, onHover }: PanelProps) {
  if (state.status === "idle") return null;
  const query = params.q.trim();

  return (
    <div
      id={id}
      className="border-line bg-surface absolute inset-x-0 top-full z-40 mt-2 overflow-hidden rounded-2xl border text-left shadow-[0_24px_48px_-16px_rgb(0_0_0/0.35),0_2px_6px_rgb(0_0_0/0.08)]"
    >
      <p className="sr-only" aria-live="polite">
        {state.status === "loading"
          ? "Searching"
          : state.status === "error"
            ? "Search failed"
            : `${state.result.data.length} of ${state.result.total} jobs shown`}
      </p>

      {state.status === "loading" && (
        <div className="text-subtle flex items-center gap-2.5 px-4 py-4 text-[14px]">
          <Loader2 size={16} className="animate-spin" aria-hidden />
          Searching jobs…
        </div>
      )}

      {state.status === "error" && (
        <div className="px-4 py-4 text-[14px]">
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
        <div className="flex items-start gap-3 px-4 py-4">
          <SearchX size={18} className="text-subtle mt-0.5 shrink-0" aria-hidden />
          <div className="text-[14px]">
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
          <div className="flex items-center justify-between px-4 pt-3 pb-1.5">
            <p className="text-subtle text-[12px] font-semibold tracking-[0.06em] uppercase">
              Top matches
            </p>
            <p className="text-subtle text-[12px]">
              {state.result.total.toLocaleString("en-IN")}
              {state.result.totalIsCapped ? "+" : ""} {state.result.total === 1 ? "job" : "jobs"}
            </p>
          </div>
          <ul role="listbox" aria-label="Top matching jobs" className="px-2 pb-2">
            {state.result.data.map((job, i) => {
              const view = buildJobCardView(job);
              const active = i === activeIndex;
              return (
                <li key={job.id} id={`${id}-${i}`} role="option" aria-selected={active}>
                  <Link
                    href={jobPath(job)}
                    onMouseEnter={() => onHover(i)}
                    className={`group flex items-center gap-3 rounded-xl px-2.5 py-2 transition-colors ${
                      active ? "bg-canvas" : "hover:bg-canvas"
                    }`}
                  >
                    <CompanyLogo
                      name={job.companyName}
                      color={job.logoColor}
                      logoUrl={job.logoUrl}
                      size={36}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="text-fg/85 block truncate text-[15px] leading-snug font-medium">
                        <Highlight text={job.title} query={query} />
                      </span>
                      <span className="text-subtle block truncate text-[13px] leading-snug">
                        {job.companyName} · {view.meta}
                      </span>
                    </span>
                    <span className="text-fg shrink-0 text-[13px] font-semibold tabular-nums">
                      {payLabel(job)}
                    </span>
                    <ArrowRight
                      size={15}
                      aria-hidden
                      className={`text-subtle hidden shrink-0 transition-opacity md:block ${
                        active ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                      }`}
                    />
                  </Link>
                </li>
              );
            })}
          </ul>
          <Link
            href={seeAllHref(params)}
            className="border-line bg-canvas/60 hover:bg-canvas text-fg flex items-center justify-between gap-3 border-t px-4 py-2.5 text-[14px] font-semibold transition-colors"
          >
            <span className="min-w-0 truncate">
              {state.result.total > state.result.data.length
                ? `See all ${state.result.total.toLocaleString("en-IN")}${
                    state.result.totalIsCapped ? "+" : ""
                  } jobs for “${query}”`
                : `Open results for “${query}”`}
            </span>
            {/* Arrow keys move through the jobs above; Enter opens the one picked. */}
            <span className="text-subtle hidden shrink-0 items-center gap-1 text-[12px] font-medium md:flex">
              <kbd className="border-line bg-surface inline-flex h-5 min-w-5 items-center justify-center rounded border px-1 font-sans">
                <ArrowUp size={11} aria-hidden />
              </kbd>
              <kbd className="border-line bg-surface inline-flex h-5 min-w-5 items-center justify-center rounded border px-1 font-sans">
                <ArrowDown size={11} aria-hidden />
              </kbd>
              <span className="ml-0.5">to choose</span>
              <kbd className="border-line bg-surface ml-2 inline-flex h-5 min-w-5 items-center justify-center rounded border px-1 font-sans">
                <CornerDownLeft size={11} aria-hidden />
              </kbd>
              <span className="ml-0.5">to open</span>
            </span>
            <ArrowRight size={16} className="shrink-0 md:hidden" aria-hidden />
          </Link>
        </>
      )}
    </div>
  );
}
