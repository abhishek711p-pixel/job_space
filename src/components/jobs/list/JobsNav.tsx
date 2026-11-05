"use client";

import { createContext, useCallback, useContext, useMemo, useTransition } from "react";
import { useRouter } from "next/navigation";
import { jobsHref, type FilterChanges, type ListFilters } from "@/lib/jobs/list-params";

type JobsNavValue = {
  filters: ListFilters;
  /** Updates the URL. Replace, not push: Back leaves the list instead of undoing filters. */
  navigate: (changes: FilterChanges) => void;
  isPending: boolean;
};

const JobsNavContext = createContext<JobsNavValue | null>(null);

export function JobsNavProvider({
  filters,
  children,
}: {
  filters: ListFilters;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const navigate = useCallback(
    (changes: FilterChanges) => {
      const href = jobsHref(filters, changes);
      startTransition(() => router.replace(href));
    },
    [filters, router],
  );

  const value = useMemo(() => ({ filters, navigate, isPending }), [filters, navigate, isPending]);
  return <JobsNavContext.Provider value={value}>{children}</JobsNavContext.Provider>;
}

export function useJobsNav(): JobsNavValue {
  const value = useContext(JobsNavContext);
  if (!value) throw new Error("useJobsNav must be used inside JobsNavProvider");
  return value;
}
