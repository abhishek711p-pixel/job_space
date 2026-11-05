import { jobQuerySchema, type JobQuery } from "@/lib/validators/job";
import { LIST_PAGE_SIZE, type ListFilterKey, type ListFilters } from "@/lib/jobs/list-params";

/**
 * Turns URL filters into a validated query. A bad value (an old link with an
 * unknown job type, say) is dropped instead of breaking the page.
 */
export function parseListQuery(filters: ListFilters): { query: JobQuery; filters: ListFilters } {
  let clean: ListFilters = { ...filters };
  for (let attempt = 0; attempt < 3; attempt++) {
    const parsed = jobQuerySchema.safeParse({ ...clean, limit: LIST_PAGE_SIZE });
    if (parsed.success) return { query: parsed.data, filters: clean };
    const bad = new Set(parsed.error.issues.map((issue) => String(issue.path[0])));
    clean = Object.fromEntries(Object.entries(clean).filter(([key]) => !bad.has(key))) as Record<
      ListFilterKey,
      string
    >;
  }
  return { query: jobQuerySchema.parse({ limit: LIST_PAGE_SIZE }), filters: {} };
}
