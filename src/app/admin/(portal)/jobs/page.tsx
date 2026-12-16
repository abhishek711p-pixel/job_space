import type { Metadata } from "next";
import Link from "@/components/ui/Link";
import { requireAdmin } from "@/lib/admin/auth";
import { Suspense } from "react";
import { connection } from "next/server";
import { CheckCircle2, Plus } from "lucide-react";
import { z } from "zod";
import AdminJobsToolbar from "@/components/admin/AdminJobsToolbar";
import CursorPagination from "@/components/admin/CursorPagination";
import DeleteJobButton from "@/components/admin/DeleteJobButton";
import StatusBadge from "@/components/admin/StatusBadge";
import StatusToggleButton from "@/components/admin/StatusToggleButton";
import CompanyLogo from "@/components/jobs/CompanyLogo";
import { JOB_STATUSES, JOB_TYPES, WORK_MODES } from "@/lib/constants";
import { formatCappedCount } from "@/lib/admin/pagination";
import { formatLpa, formatStipend, workModeLabel } from "@/lib/format";
import {
  ADMIN_JOB_DATE_RANGES,
  ADMIN_JOB_SORTS,
  getCategoryOptions,
  listAdminJobs,
} from "@/lib/services/admin-jobs";

export const metadata: Metadata = { title: "Jobs · Admin · Job Space" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const filtersSchema = z.object({
  status: z.enum(JOB_STATUSES).optional().catch(undefined),
  category: z.string().trim().max(80).optional().catch(undefined),
  workMode: z.enum(WORK_MODES).optional().catch(undefined),
  type: z.enum(JOB_TYPES).optional().catch(undefined),
  dateRange: z.enum(ADMIN_JOB_DATE_RANGES).default("all").catch("all"),
  sort: z.enum(ADMIN_JOB_SORTS).default("updated_desc").catch("updated_desc"),
  search: z.string().trim().max(100).optional().catch(undefined),
  cursor: z.string().max(300).optional().catch(undefined),
  dir: z.enum(["next", "prev"]).default("next").catch("next"),
  saved: z.enum(["created", "updated", "draft"]).optional().catch(undefined),
});

type Filters = z.infer<typeof filtersSchema>;

function hrefWith(f: Filters, patch: { cursor?: string | null; dir?: "next" | "prev" | null }) {
  const sp = new URLSearchParams();
  if (f.status) sp.set("status", f.status);
  if (f.category) sp.set("category", f.category);
  if (f.workMode) sp.set("workMode", f.workMode);
  if (f.type) sp.set("type", f.type);
  if (f.dateRange !== "all") sp.set("dateRange", f.dateRange);
  if (f.sort !== "updated_desc") sp.set("sort", f.sort);
  if (f.search) sp.set("search", f.search);
  if (patch.cursor) sp.set("cursor", patch.cursor);
  if (patch.dir && patch.cursor) sp.set("dir", patch.dir);
  const qs = sp.toString();
  return qs ? `/admin/jobs?${qs}` : "/admin/jobs";
}

export default function AdminJobsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-fg text-2xl font-bold tracking-tight md:text-3xl">Jobs</h1>
          <p className="text-subtle mt-1 text-[15px]">
            Create, filter, edit, publish, and remove job listings cleanly at scale.
          </p>
        </div>
        <Link
          href="/admin/jobs/new"
          className="bg-fg text-canvas flex items-center gap-2 rounded-xl px-4 py-2.5 text-[15px] font-semibold transition-opacity hover:opacity-90"
        >
          <Plus size={18} aria-hidden />
          Add Job
        </Link>
      </div>

      <Suspense fallback={<TableSkeleton />}>
        <JobsTable searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function JobsTable({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  await requireAdmin("/admin/jobs");
  const filters = filtersSchema.parse(await searchParams);

  const [result, categories] = await Promise.all([listAdminJobs(filters), getCategoryOptions()]);

  const summary = formatCappedCount(result.total, result.totalCapped, "job", "jobs");
  const prevHref = result.prevCursor
    ? hrefWith(filters, { cursor: result.prevCursor, dir: "prev" })
    : "/admin/jobs";
  const nextHref = result.nextCursor
    ? hrefWith(filters, { cursor: result.nextCursor, dir: "next" })
    : "/admin/jobs";

  return (
    <div className="mt-6 space-y-4">
      {filters.saved && (
        <p
          role="status"
          className="bg-success-soft text-success flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium"
        >
          <CheckCircle2 size={18} aria-hidden />
          {filters.saved === "created"
            ? "Job published. It's live on the site now."
            : filters.saved === "draft"
              ? "Job saved as draft."
              : "Changes saved."}
        </p>
      )}

      <AdminJobsToolbar
        status={filters.status}
        category={filters.category}
        workMode={filters.workMode}
        type={filters.type}
        dateRange={filters.dateRange}
        sort={filters.sort}
        search={filters.search}
        categories={categories}
      />

      <p className="text-subtle text-sm">{summary}</p>

      {result.jobs.length === 0 ? (
        <div className="border-line bg-surface rounded-2xl border p-8 text-center">
          <p className="text-fg text-[17px] font-semibold">No jobs match</p>
          <p className="text-subtle mt-1 text-[15px]">
            Try another filter or search term, or add a new job listing.
          </p>
        </div>
      ) : (
        <>
          <ul className="space-y-3 md:hidden">
            {result.jobs.map((job) => (
              <li key={job.id} className="border-line bg-surface rounded-2xl border p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-fg truncate text-[16px] font-semibold">{job.title}</p>
                    <p className="text-subtle truncate text-sm">
                      {job.company.name} · {job.workMode === "REMOTE" ? "Remote" : job.city}
                    </p>
                  </div>
                  <StatusBadge status={job.status} />
                </div>
                <p className="text-subtle mt-1.5 text-xs">
                  {job.category.name} · Level {job.level}
                </p>
                <p className="text-fg mt-2 text-sm">
                  {job.type === "INTERNSHIP"
                    ? (formatStipend(job.stipendMin, job.stipendMax) ?? "Unpaid") + " /mo"
                    : (formatLpa(job.salaryMin, job.salaryMax) ?? "Salary not set")}
                  {job.openings ? ` · ${job.openings} openings` : ""}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Link
                    href={`/admin/jobs/${job.slug || job.id}/edit`}
                    className="border-line text-fg rounded-lg border px-3 py-1.5 text-sm font-medium"
                  >
                    Edit
                  </Link>
                  <StatusToggleButton id={job.id} status={job.status} />
                  <DeleteJobButton
                    id={job.id}
                    title={job.title}
                    applicantsCount={job.applicantsCount}
                  />
                </div>
              </li>
            ))}
          </ul>

          <div className="border-line bg-surface hidden overflow-x-auto rounded-2xl border md:block">
            <table className="w-full text-left text-[15px]">
              <thead className="border-line text-subtle border-b text-sm">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Job
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Category
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Location
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Pay
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Openings
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Applied
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Status
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-line divide-y">
                {result.jobs.map((job) => (
                  <tr key={job.id}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <CompanyLogo
                          name={job.company.name}
                          color={job.company.logoColor ?? undefined}
                          logoUrl={job.company.logoUrl}
                          size={36}
                        />
                        <div className="min-w-0">
                          <p className="text-fg truncate font-medium">{job.title}</p>
                          <p className="text-subtle truncate text-sm">
                            {job.company.name} · Level {job.level}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="text-fg px-4 py-3">{job.category.name}</td>
                    <td className="text-fg px-4 py-3">
                      {job.workMode === "REMOTE"
                        ? "Remote"
                        : `${job.city} · ${workModeLabel(job.workMode)}`}
                    </td>
                    <td className="text-fg px-4 py-3">
                      {job.type === "INTERNSHIP"
                        ? (formatStipend(job.stipendMin, job.stipendMax) ?? "Unpaid") + " /mo"
                        : (formatLpa(job.salaryMin, job.salaryMax) ?? "Not set")}
                    </td>
                    <td className="text-fg px-4 py-3">
                      {job.openings ?? <span className="text-subtle">Not set</span>}
                    </td>
                    <td className="text-fg px-4 py-3 tabular-nums">
                      <Link
                        href={`/admin/applications?job=${job.id}`}
                        className="underline underline-offset-2"
                      >
                        {job.applicantsCount.toLocaleString("en-IN")}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={job.status} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <Link
                          href={`/admin/jobs/${job.slug || job.id}/edit`}
                          className="border-line text-fg hover:bg-canvas rounded-lg border px-3 py-1.5 text-sm font-medium"
                        >
                          Edit
                        </Link>
                        <StatusToggleButton id={job.id} status={job.status} />
                        <DeleteJobButton
                          id={job.id}
                          title={job.title}
                          applicantsCount={job.applicantsCount}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <CursorPagination
        hasPrev={result.hasPrev}
        hasNext={result.hasNext}
        prevHref={prevHref}
        nextHref={nextHref}
        summary={summary}
      />
    </div>
  );
}

function TableSkeleton() {
  return (
    <div className="mt-6 animate-pulse space-y-3" aria-busy="true" aria-label="Loading jobs">
      <div className="bg-line h-10 w-72 rounded-full" />
      <div className="bg-line h-11 rounded-xl" />
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} className="bg-line h-16 rounded-2xl" />
      ))}
    </div>
  );
}
