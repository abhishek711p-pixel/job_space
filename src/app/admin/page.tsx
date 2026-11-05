import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Plus } from "lucide-react";
import StatusBadge from "@/components/admin/StatusBadge";
import { getAdminStats } from "@/lib/services/admin-jobs";

export default function AdminDashboardPage() {
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-fg md:text-3xl">Dashboard</h1>
          <p className="mt-1 text-[15px] text-subtle">Everything live on Job Space, at a glance.</p>
        </div>
        <Link
          href="/admin/jobs/new"
          className="flex items-center gap-2 rounded-xl bg-fg px-4 py-2.5 text-[15px] font-semibold text-canvas"
        >
          <Plus size={18} aria-hidden />
          Post a job
        </Link>
      </div>

      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardContent />
      </Suspense>
    </>
  );
}

async function DashboardContent() {
  await connection();
  const stats = await getAdminStats();

  const cards = [
    { label: "Published jobs", value: stats.published },
    { label: "Closed jobs", value: stats.closed },
    { label: "Drafts", value: stats.drafts },
    { label: "Total applicants", value: stats.applicants.toLocaleString("en-IN") },
  ];

  return (
    <div className="mt-6 space-y-6">
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {cards.map((c) => (
          <li key={c.label} className="rounded-2xl border border-line bg-surface p-4">
            <p className="text-sm text-subtle">{c.label}</p>
            <p className="mt-2 text-2xl font-bold tracking-tight text-fg">{c.value}</p>
          </li>
        ))}
      </ul>

      <div className="grid gap-6 md:grid-cols-3">
        <section className="rounded-2xl border border-line bg-surface p-4 md:p-5">
          <h2 className="text-[17px] font-semibold text-fg">Live jobs by category</h2>
          <ul className="mt-3 divide-y divide-line">
            {stats.categories.map((c) => (
              <li key={c.slug} className="flex items-center justify-between py-2.5 text-[15px]">
                <span className="text-fg">{c.name}</span>
                <span className="font-semibold text-fg">{c.count}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-line bg-surface p-4 md:col-span-2 md:p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-[17px] font-semibold text-fg">Recently updated</h2>
            <Link href="/admin/jobs" className="text-sm font-medium text-accent underline underline-offset-4">
              All jobs
            </Link>
          </div>
          {stats.recent.length === 0 ? (
            <p className="mt-4 text-[15px] text-subtle">No jobs yet. Post the first one.</p>
          ) : (
            <ul className="mt-3 divide-y divide-line">
              {stats.recent.map((job) => (
                <li key={job.id} className="flex items-center gap-3 py-3">
                  <span
                    aria-hidden
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-sm font-semibold text-white"
                    style={{ backgroundColor: job.company.logoColor }}
                  >
                    {job.company.name.charAt(0)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-medium text-fg">{job.title}</p>
                    <p className="truncate text-sm text-subtle">{job.company.name}</p>
                  </div>
                  <StatusBadge status={job.status} />
                  <Link
                    href={`/admin/jobs/${job.id}/edit`}
                    className="rounded-lg border border-line px-3 py-1.5 text-sm font-medium text-fg hover:bg-canvas"
                  >
                    Edit
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="mt-6 animate-pulse space-y-6" aria-busy="true" aria-label="Loading dashboard">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-24 rounded-2xl bg-line" />
        ))}
      </div>
      <div className="h-64 rounded-2xl bg-line" />
    </div>
  );
}
