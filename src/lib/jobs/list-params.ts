const LIST_FILTER_KEYS = [
  "search",
  "location",
  "type",
  "workMode",
  "experience",
  "category",
  "minSalary",
  "sort",
] as const;

export type ListFilterKey = (typeof LIST_FILTER_KEYS)[number];
export type ListFilters = Partial<Record<ListFilterKey, string>>;
export type FilterChanges = Partial<Record<ListFilterKey, string | null>>;

export const LIST_PAGE_SIZE = 20;

export const QUICK_REMOTE = "REMOTE";
export const QUICK_FRESHER = "fresher";
export const QUICK_MIN_SALARY = "800000";

export function pickFilters(raw: Record<string, string | string[] | undefined>): ListFilters {
  const filters: ListFilters = {};
  for (const key of LIST_FILTER_KEYS) {
    const value = raw[key];
    const first = Array.isArray(value) ? value[0] : value;
    const trimmed = first?.trim();
    if (trimmed) filters[key] = trimmed;
  }
  return filters;
}

export function filtersQuery(filters: ListFilters): string {
  const params = new URLSearchParams();
  for (const key of LIST_FILTER_KEYS) {
    const value = filters[key];
    if (value) params.set(key, value);
  }
  return params.toString();
}

export function applyChanges(filters: ListFilters, changes: FilterChanges): ListFilters {
  const next: ListFilters = { ...filters };
  for (const [key, value] of Object.entries(changes) as [ListFilterKey, string | null][]) {
    const trimmed = value?.trim();
    if (trimmed) next[key] = trimmed;
    else delete next[key];
  }
  if (!next.search && next.sort === "relevance") delete next.sort;
  return next;
}

export function jobsHref(filters: ListFilters, changes: FilterChanges = {}): string {
  const query = filtersQuery(applyChanges(filters, changes));
  return query ? `/jobs?${query}` : "/jobs";
}

export function sheetFilterCount(filters: ListFilters): number {
  const keys: ListFilterKey[] = ["type", "workMode", "experience", "category", "minSalary"];
  return keys.filter((key) => Boolean(filters[key])).length;
}

export function hasAnyFilter(filters: ListFilters): boolean {
  return LIST_FILTER_KEYS.some((key) => key !== "sort" && Boolean(filters[key]));
}

export type JobListPagination = {
  page: number;
  limit: number;
  total: number;
  totalIsCapped: boolean;
  totalPages: number;
  hasMore: boolean;
  nextCursor: string | null;
};

export function countLabel(total: number, capped: boolean): string {
  const n = `${total.toLocaleString("en-IN")}${capped ? "+" : ""}`;
  return total === 1 && !capped ? "1 job" : `${n} jobs`;
}
