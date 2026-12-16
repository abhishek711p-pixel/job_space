export type JobRef = { id: string; slug?: string | null };

export function jobPath(job: JobRef) {
  return `/jobs/${encodeURIComponent(job.slug || job.id)}`;
}

export function jobBookingPath(job?: JobRef | null) {
  return job ? `${jobPath(job)}/book` : "/qualify/book";
}

export function withQuery(path: string, params: Record<string, string | string[] | undefined>) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (Array.isArray(value)) value.forEach((entry) => query.append(key, entry));
    else if (value !== undefined) query.set(key, value);
  }
  return query.size ? `${path}?${query}` : path;
}
