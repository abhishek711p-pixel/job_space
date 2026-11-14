"use client";

import { useEffect, useState } from "react";
import { Bookmark } from "lucide-react";
import EmptyState from "@/components/account/EmptyState";
import JobCard from "@/components/jobs/JobCard";
import { getSavedJobCardsAction } from "@/app/saved/actions";
import type { JobCardData } from "@/lib/jobs/card";
import { removeSaved, useSavedIds } from "@/lib/saved-jobs";

function Skeleton() {
  return (
    <ul className="mt-6 space-y-3" aria-busy="true" aria-label="Loading saved jobs">
      {[0, 1, 2].map((i) => (
        <li key={i} className="border-line bg-surface h-36 animate-pulse rounded-2xl border" />
      ))}
    </ul>
  );
}

/** The learner's bookmarked jobs, newest first. Unsaving removes the card straight away. */
export default function SavedJobsView() {
  const ids = useSavedIds();
  const [cards, setCards] = useState<Map<string, JobCardData>>(new Map());
  const [closed, setClosed] = useState<string[]>([]);
  const [loaded, setLoaded] = useState<Set<string>>(new Set());
  const [error, setError] = useState(false);
  // Bumped by "Try again" so the same ids are fetched once more.
  const [attempt, setAttempt] = useState(0);

  // Fetch only ids we haven't loaded yet; unsaving just filters what's on screen.
  const missing = ids?.filter((id) => !loaded.has(id)) ?? [];
  const missingKey = missing.join(",");

  useEffect(() => {
    if (!missingKey) return;
    const wanted = missingKey.split(",");
    let cancelled = false;
    getSavedJobCardsAction(wanted)
      .then((result) => {
        if (cancelled) return;
        setCards((prev) => {
          const next = new Map(prev);
          result.cards.forEach((c) => next.set(c.id, c));
          return next;
        });
        setClosed((prev) => [...new Set([...prev, ...result.closedIds])]);
        setLoaded((prev) => new Set([...prev, ...wanted]));
        setError(false);
      })
      .catch(() => {
        if (!cancelled) setError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [missingKey, attempt]);

  if (ids === null) return <Skeleton />;

  if (ids.length === 0) {
    return (
      <EmptyState
        icon={Bookmark}
        title="No saved jobs yet"
        body="Tap the bookmark on any job to keep it here. Saved jobs stay on your account when you're signed in."
        action={{ href: "/jobs", label: "Browse jobs" }}
      />
    );
  }

  if (error) {
    return (
      <div role="alert" className="border-line bg-surface mt-6 rounded-2xl border p-5">
        <p className="text-fg text-[15px]">
          We couldn&apos;t load your saved jobs. Check your connection and try again.
        </p>
        <button
          type="button"
          onClick={() => {
            setError(false);
            setAttempt((n) => n + 1);
          }}
          className="bg-fg text-canvas mt-4 rounded-xl px-5 py-2.5 text-[15px] font-semibold"
        >
          Try again
        </button>
      </div>
    );
  }

  if (missing.length > 0 && cards.size === 0) return <Skeleton />;

  const visible = ids.flatMap((id) => {
    const card = cards.get(id);
    return card ? [card] : [];
  });
  const closedNow = closed.filter((id) => ids.includes(id));

  return (
    <>
      <p className="text-subtle mt-5 text-[15px]">
        {visible.length} {visible.length === 1 ? "job" : "jobs"} saved
      </p>
      <ul className="mt-3 space-y-3">
        {visible.map((job) => (
          <li key={job.id}>
            <JobCard job={job} />
          </li>
        ))}
      </ul>
      {closedNow.length > 0 && (
        <div className="border-line bg-surface mt-4 flex items-center justify-between gap-3 rounded-2xl border p-4">
          <p className="text-subtle text-[15px]">
            {closedNow.length} saved {closedNow.length === 1 ? "job has" : "jobs have"} closed.
          </p>
          <button
            type="button"
            onClick={() => removeSaved(closedNow)}
            className="text-accent shrink-0 text-[15px] font-semibold"
          >
            Remove
          </button>
        </div>
      )}
    </>
  );
}
