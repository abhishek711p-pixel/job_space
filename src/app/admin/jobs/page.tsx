import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { CheckCircle2, Plus, Search } from "lucide-react";
import { z } from "zod";
import StatusBadge from "@/components/admin/StatusBadge";
import StatusToggleButton from "@/components/admin/StatusToggleButton";
import { listAdminJobs } from "@/lib/services/admin-jobs";
import { formatLpa, formatStipend, workModeLabel } from "@/lib/format";
import { JOB_STATUSES } from "@/lib/constants";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const filtersSchema = z.object({
  status: z.enum(JOB_STATUSES).optional().catch(undefined),
  search: z.string().trim().max(100).optional().catch(undefined),
  page: z.coerce.number().int().min(1).default(1).catch(1),
  saved: z.enum(["created", "updated"]).optional().catch(undefined),
});

const tabs = [
  { label: "All", status: undefined },
  { label: "Published", status: "PUBLISHED" },
  { label: "Closed", status: "CLOSED" },
] as const;

export default function AdminJobsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-fg md:text-3xl">Jobs</h1>
          <p className="mt-1 text-[15px] text-subtle">Publish, edit and close listings.</p>
        </div>
        <Link
          href="/admin/jobs/new"
          className="flex items-center gap-2 rounded-xl bg-fg px-4 py-2.5 text-[15px] font-semibold text-canvas"
        >
          <Plus size={18} aria-hidden />
          Post a job
        </Link>
      </div>

      <Suspense fallback={<TableSkeleton />}>
        <JobsTable searchParams={searchParams} />
      </Suspense>
    </>
  );
}

function hrefWith(params: { status?: string; search?: string; page?: number }) {
  const sp = new URLSearchParams();
  if (params.status) sp.set("status", params.status);
  if (params.search) sp.set("search", params.search);
  if (params.page && params.page > 1) sp.set("page", String(params.page));
  const qs = sp.toString();
  return qs ? `/admin/jobs?${qs}` : "/admin/jobs";
}

async function JobsTable({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  const filters = filtersSchema.parse(await searchParams);
  const { jobs, total, totalPages } = await listAdminJobs(filters);

  return (
    <div className="mt-6 space-y-4">
      {filters.saved && (
        <p
          role="status"
          className="flex items-center gap-2 rounded-xl bg-success-soft px-4 py-3 text-sm font-medium text-success"
        >
          <CheckCircle2 size={18} aria-hidden />
          {filters.saved === "created" ? "Job published. It's live on the site now." : "Changes saved."}
        </p>
      )}

      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <nav aria-label="Filter by status" className="flex gap-1">
          {tabs.map((t) => {
            const active = filters.status === t.status;
            return (
              <Link
                key={t.label}
                href={hrefWith({ status: t.status, search: filters.search })}
                aria-current={active ? "page" : undefined}
                className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                  active ? "bg-fg text-canvas" : "border border-line text-fg hover:bg-surface"
                }`}
              >
                {t.label}
              </Link>
            );
          })}
        </nav>

        <form action="/admin/jobs" role="search" className="flex items-center gap-2">
          {filters.status && <input type="hidden" name="status" value={filters.status} />}
          <div className="relative">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-subtle" aria-hidden />
            <label htmlFor="admin-search" className="sr-only">
              Search jobs
            </label>
            <input
              id="admin-search"
              name="search"
              type="search"
              defaultValue={filters.search}
              placeholder="Title, company, city, skill"
              className="w-full rounded-xl border border-line bg-surface py-2.5 pl-9 pr-3 text-[15px] text-fg placeholder:text-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-accent md:w-72"
            />
          </div>
          <button type="submit" className="rounded-xl border border-line px-4 py-2.5 text-sm font-medium text-fg hover:bg-surface">
            Search
          </button>
        </form>
      </div>

      <p className="text-sm text-subtle">
        {total} {total === 1 ? "job" : "jobs"}
      </p>

      {jobs.length === 0 ? (
        <div className="rounded-2xl border border-line bg-surface p-8 text-center">
          <p className="text-[17px] font-semibold text-fg">No jobs here</p>
          <p className="mt-1 text-[15px] text-subtle">Try another filter, or post a new job.</p>
        </div>
      ) : (
        <>
          <ul className="space-y-3 md:hidden">
            {jobs.map((job) => (
              <li key={job.id} className="rounded-2xl border border-line bg-surface p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-[16px] font-semibold text-fg">{job.title}</p>
                    <p className="truncate text-sm text-subtle">
                      {job.company.name} · {job.workMode === "REMOTE" ? "Remote" : job.city}
                    </p>
                  </div>
                  <StatusBadge status={job.status} />
                </div>
                <p className="mt-2 text-sm text-fg">
                  {job.type === "INTERNSHIP"
                    ? (formatStipend(job.stipendMin, job.stipendMax) ?? "Unpaid") + " /mo"
                    : (formatLpa(job.salaryMin, job.salaryMax) ?? "Salary not set")}
                </p>
                <div className="mt-3 flex gap-2">
                  <Link href={`/admin/jobs/${job.id}/edit`} className="rounded-lg border border-line px-3 py-1.5 text-sm font-medium text-fg">
                    Edit
                  </Link>
                  <StatusToggleButton id={job.id} status={job.status} />
                </div>
              </li>
            ))}
          </ul>

          <div className="hidden overflow-hidden rounded-2xl border border-line bg-surface md:block">
            <table className="w-full text-left text-[15px]">
              <thead className="border-b border-line text-sm text-subtle">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">Job</th>
                  <th scope="col" className="px-4 py-3 font-medium">Category</th>
                  <th scope="col" className="px-4 py-3 font-medium">Location</th>
                  <th scope="col" className="px-4 py-3 font-medium">Pay</th>
                  <th scope="col" className="px-4 py-3 font-medium">Applied</th>
                  <th scope="col" className="px-4 py-3 font-medium">Status</th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {jobs.map((job) => (
                  <tr key={job.id}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <span
                          aria-hidden
                          className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-sm font-semibold text-white"
                          style={{ backgroundColor: job.company.logoColor }}
                        >
                          {job.company.name.charAt(0)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-medium text-fg">{job.title}</p>
                          <p className="truncate text-sm text-subtle">{job.company.name}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-fg">{job.category.name}</td>
                    <td className="px-4 py-3 text-fg">
                      {job.workMode === "REMOTE" ? "Remote" : `${job.city} · ${workModeLabel(job.workMode)}`}
                    </td>
                    <td className="px-4 py-3 text-fg">
                      {job.type === "INTERNSHIP"
                        ? (formatStipend(job.stipendMin, job.stipendMax) ?? "Unpaid") + " /mo"
                        : (formatLpa(job.salaryMin, job.salaryMax) ?? "Not set")}
                    </td>
                    <td className="px-4 py-3 text-fg">{job.applicantsCount}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={job.status} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <Link
                          href={`/admin/jobs/${job.id}/edit`}
                          className="rounded-lg border border-line px-3 py-1.5 text-sm font-medium text-fg hover:bg-canvas"
                        >
                          Edit
                        </Link>
                        <StatusToggleButton id={job.id} status={job.status} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {totalPages > 1 && (
        <nav aria-label="Pagination" className="flex items-center justify-between pt-2">
          {filters.page > 1 ? (
            <Link href={hrefWith({ ...filters, page: filters.page - 1 })} className="rounded-lg border border-line px-4 py-2 text-sm font-medium text-fg">
              Previous
            </Link>
          ) : (
            <span />
          )}
          <span className="text-sm text-subtle">
            Page {filters.page} of {totalPages}
          </span>
          {filters.page < totalPages ? (
            <Link href={hrefWith({ ...filters, page: filters.page + 1 })} className="rounded-lg border border-line px-4 py-2 text-sm font-medium text-fg">
              Next
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </div>
  );
}

function TableSkeleton() {
  return (
    <div className="mt-6 animate-pulse space-y-3" aria-busy="true" aria-label="Loading jobs">
      <div className="h-10 w-72 rounded-full bg-line" />
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} className="h-16 rounded-2xl bg-line" />
      ))}
    </div>
  );
}
