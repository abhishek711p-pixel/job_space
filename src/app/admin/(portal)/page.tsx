import Link from "@/components/ui/Link";
import { requireAdmin } from "@/lib/admin/auth";
import { Suspense } from "react";
import { connection } from "next/server";
import { Plus } from "lucide-react";
import StatusBadge from "@/components/admin/StatusBadge";
import { getAdminStats } from "@/lib/services/admin-jobs";
import CompanyLogo from "@/components/jobs/CompanyLogo";
import CodingSyncCard from "@/components/admin/CodingSyncCard";
import { codingQueueSize, lineupxConfig } from "@/lib/services/coding";

export default function AdminDashboardPage() {
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-fg text-2xl font-bold tracking-tight md:text-3xl">Dashboard</h1>
          <p className="text-subtle mt-1 text-[15px]">Everything live on Job Space, at a glance.</p>
        </div>
        <Link
          href="/admin/jobs/new"
          className="bg-fg text-canvas flex items-center gap-2 rounded-xl px-4 py-2.5 text-[15px] font-semibold"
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
  await requireAdmin("/admin");
  const [stats, codingQueued] = await Promise.all([getAdminStats(), codingQueueSize()]);

  const cards = [
    { label: "Published jobs", value: stats.published },
    { label: "Closed jobs", value: stats.closed },
    { label: "Drafts", value: stats.drafts },
    { label: "Total applicants", value: stats.applicants.toLocaleString("en-IN") },
  ];

  return (
    <div className="mt-6 space-y-6">
      <CodingSyncCard queued={codingQueued} on={lineupxConfig() !== null} />
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {cards.map((c) => (
          <li key={c.label} className="border-line bg-surface rounded-2xl border p-4">
            <p className="text-subtle text-sm">{c.label}</p>
            <p className="text-fg mt-2 text-2xl font-bold tracking-tight">{c.value}</p>
          </li>
        ))}
      </ul>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <section className="border-line bg-surface rounded-2xl border p-4 md:p-5">
          <h2 className="text-fg text-[17px] font-semibold">Live jobs by category</h2>
          <ul className="divide-line mt-3 divide-y">
            {stats.categories.map((c) => (
              <li key={c.slug} className="flex items-center justify-between py-2.5 text-[15px]">
                <span className="text-fg">{c.name}</span>
                <span className="text-fg font-semibold">{c.count}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="border-line bg-surface rounded-2xl border p-4 md:col-span-2 md:p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-fg text-[17px] font-semibold">Recently updated</h2>
            <Link
              href="/admin/jobs"
              className="text-accent text-sm font-medium underline underline-offset-4"
            >
              All jobs
            </Link>
          </div>
          {stats.recent.length === 0 ? (
            <p className="text-subtle mt-4 text-[15px]">No jobs yet. Post the first one.</p>
          ) : (
            <ul className="divide-line mt-3 divide-y">
              {stats.recent.map((job) => (
                <li key={job.id} className="flex items-center gap-3 py-3">
                  <CompanyLogo
                    name={job.company.name}
                    color={job.company.logoColor}
                    logoUrl={job.company.logoUrl}
                    size={36}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-fg truncate text-[15px] font-medium">{job.title}</p>
                    <p className="text-subtle truncate text-sm">{job.company.name}</p>
                  </div>
                  <StatusBadge status={job.status} />
                  <Link
                    href={`/admin/jobs/${job.id}/edit`}
                    className="border-line text-fg hover:bg-canvas rounded-lg border px-3 py-1.5 text-sm font-medium"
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
          <div key={i} className="bg-line h-24 rounded-2xl" />
        ))}
      </div>
      <div className="bg-line h-64 rounded-2xl" />
    </div>
  );
}
