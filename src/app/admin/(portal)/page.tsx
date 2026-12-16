import Link from "@/components/ui/Link";
import { requireAdmin } from "@/lib/admin/auth";
import { Suspense } from "react";
import { connection } from "next/server";
import { Plus } from "lucide-react";
import StatusBadge from "@/components/admin/StatusBadge";
import DashboardPreviewCard from "@/components/admin/DashboardPreviewCard";
import StatusPill from "@/components/applications/StatusPill";
import CompanyLogo from "@/components/jobs/CompanyLogo";
import { getAdminStats } from "@/lib/services/admin-jobs";
import { countBookingsForAdmin, recentBookingsForAdmin } from "@/lib/services/qualify";
import { countLearnersForAdmin } from "@/lib/services/admin-learners";
import { formatPhone } from "@/lib/auth/phone";
import { formatIstDate, formatIstDay, formatIstTime, roundFormatFor } from "@/lib/qualify/rules";
import { getPublishedCmsConfig } from "@/lib/services/cms";
import { sortedLevels } from "@/lib/cms/helpers";
import { CATEGORY_ICONS, FALLBACK_ICON } from "@/lib/icons";

export default function AdminDashboardPage() {
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-fg text-2xl font-bold tracking-tight md:text-3xl">Dashboard</h1>
          <p className="text-subtle mt-1 text-[15px]">
            Overview, quick metrics, and recent activity across Job Space.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/jobs/new"
            className="bg-fg text-canvas flex items-center gap-2 rounded-xl px-4 py-2.5 text-[15px] font-semibold transition-opacity hover:opacity-90"
          >
            <Plus size={18} aria-hidden />
            Add Job
          </Link>
        </div>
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
  const now = new Date();
  const [cms, stats, rounds, latestBookings, learners] = await Promise.all([
    getPublishedCmsConfig(),
    getAdminStats(),
    countBookingsForAdmin(now),
    recentBookingsForAdmin(5),
    countLearnersForAdmin(now),
  ]);
  const formatMap = roundFormatFor(cms.rules, cms.levels);
  const levels = sortedLevels(cms.levels);
  const passports: Record<number, number> = {
    1: learners.level1,
    2: learners.level2,
    3: learners.level3,
    4: learners.level4,
    5: learners.level5,
    6: learners.level6,
  };

  const cards = [
    { label: "Published jobs", value: stats.published, href: "/admin/jobs?status=PUBLISHED" },
    { label: "Total applicants", value: stats.applicants, href: "/admin/applications" },
    { label: "Categories", value: stats.totalCategories, href: "/admin/categories" },
    { label: "Rounds booked", value: rounds.open, href: "/admin/rounds" },
    { label: "Awaiting result", value: rounds.awaiting, href: "/admin/rounds?tab=awaiting" },
    {
      label: "Closed / drafts",
      value: stats.closed + stats.drafts,
      href: "/admin/jobs?status=CLOSED",
    },
  ];

  const hasMoreBookings = latestBookings.total > latestBookings.rows.length;

  return (
    <div className="mt-6 space-y-6">
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {cards.map((c) => (
          <li key={c.label}>
            <Link
              href={c.href}
              className="border-line bg-surface hover:border-fg/30 block h-full rounded-2xl border p-4 transition-colors"
            >
              <p className="text-subtle text-sm">{c.label}</p>
              <p className="text-fg mt-2 text-2xl font-bold tracking-tight tabular-nums">
                {c.value.toLocaleString("en-IN")}
              </p>
            </Link>
          </li>
        ))}
      </ul>

      <section className="border-line bg-surface rounded-2xl border p-4 md:p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-fg text-[17px] font-semibold">Valid passports</h2>
          <Link
            href="/admin/learners"
            className="text-accent text-sm font-medium underline underline-offset-4"
          >
            Round learners ({learners.all.toLocaleString("en-IN")})
          </Link>
        </div>
        <ul className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-4">
          {levels.map((lvl) => (
            <li key={lvl.level}>
              <Link
                href={`/admin/learners?filter=level${lvl.level}`}
                className="border-line hover:bg-canvas block rounded-xl border p-3 transition-colors"
              >
                <p className="text-subtle text-sm">
                  Level {lvl.level} · {lvl.name}
                </p>
                <p className="text-fg mt-1 text-2xl font-bold tracking-tight tabular-nums">
                  {(passports[lvl.level] ?? 0).toLocaleString("en-IN")}
                </p>
              </Link>
            </li>
          ))}
          <li>
            <Link
              href="/admin/learners?filter=none"
              className="border-line hover:bg-canvas block rounded-xl border p-3 transition-colors"
            >
              <p className="text-subtle text-sm">Tested, no passport</p>
              <p className="text-fg mt-1 text-2xl font-bold tracking-tight tabular-nums">
                {learners.none.toLocaleString("en-IN")}
              </p>
            </Link>
          </li>
        </ul>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-start">
        <DashboardPreviewCard
          title="Latest Jobs"
          subtitle="Most recently updated listings"
          headerAction={
            <Link
              href="/admin/jobs/new"
              className="text-accent text-xs font-semibold hover:underline"
            >
              + Add Job
            </Link>
          }
          hasMore={stats.hasMoreJobs}
          viewMoreHref="/admin/jobs"
        >
          {stats.recent.length === 0 ? (
            <p className="text-subtle mt-2 text-sm">No jobs yet. Add the first job.</p>
          ) : (
            <ul className="divide-line mt-1 divide-y">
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
                    <p className="text-subtle truncate text-xs">
                      {job.company.name} · {job.category.name}
                    </p>
                  </div>
                  <StatusBadge status={job.status} />
                  <Link
                    href={`/admin/jobs/${job.slug || job.id}/edit`}
                    className="border-line text-fg hover:bg-canvas shrink-0 rounded-lg border px-2.5 py-1 text-xs font-medium"
                  >
                    Edit
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </DashboardPreviewCard>

        <DashboardPreviewCard
          title="Latest Categories"
          subtitle="Categories & live role distribution"
          headerAction={
            <Link
              href="/admin/categories"
              className="text-accent text-xs font-semibold hover:underline"
            >
              Manage categories
            </Link>
          }
          hasMore={stats.hasMoreCategories}
          viewMoreHref="/admin/categories"
        >
          {stats.categories.length === 0 ? (
            <p className="text-subtle mt-2 text-sm">No categories created yet.</p>
          ) : (
            <ul className="divide-line mt-1 divide-y">
              {stats.categories.map((c) => {
                const Icon = CATEGORY_ICONS[c.icon] ?? FALLBACK_ICON;
                return (
                  <li key={c.slug} className="flex items-center justify-between gap-3 py-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="bg-canvas border-line text-fg grid h-9 w-9 shrink-0 place-items-center rounded-xl border">
                        <Icon size={16} aria-hidden />
                      </span>
                      <div className="min-w-0">
                        <p className="text-fg truncate text-[15px] font-medium">{c.name}</p>
                        <p className="text-subtle truncate font-mono text-xs">{c.slug}</p>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-fg text-sm font-semibold tabular-nums">
                        {c.publishedJobs.toLocaleString("en-IN")} live
                      </p>
                      <p className="text-subtle text-xs tabular-nums">
                        {c.totalJobs.toLocaleString("en-IN")} total
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </DashboardPreviewCard>

        <DashboardPreviewCard
          title="Recent Users"
          subtitle="Latest registered candidates"
          hasMore={stats.hasMoreUsers}
          viewMoreHref="/admin/learners?filter=registered"
        >
          {stats.recentUsers.length === 0 ? (
            <p className="text-subtle mt-2 text-sm">No users registered yet.</p>
          ) : (
            <ul className="divide-line mt-1 divide-y">
              {stats.recentUsers.map((u) => {
                const p = u.passports[0];
                const hasValidPassport = p ? p.validTo > now : false;
                return (
                  <li key={u.id} className="py-3">
                    <Link
                      href={`/admin/learners/${u.id}`}
                      className="flex items-center justify-between gap-3 hover:opacity-85"
                    >
                      <div className="min-w-0">
                        <p className="text-fg truncate text-[15px] font-medium">
                          {u.name ?? "Unnamed user"}
                        </p>
                        <p className="text-subtle truncate text-xs">
                          {u.phone ? formatPhone(u.phone) : (u.email ?? "No contact")}
                          {u.city ? ` · ${u.city}` : ""}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        {hasValidPassport && p ? (
                          <span className="bg-success-soft text-success rounded-full px-2.5 py-0.5 text-xs font-semibold">
                            Level {p.level}
                          </span>
                        ) : (
                          <span className="text-subtle text-xs">
                            Joined {formatIstDate(u.createdAt)}
                          </span>
                        )}
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </DashboardPreviewCard>

        <DashboardPreviewCard
          title="Recent Applications"
          subtitle="Latest candidate submissions"
          hasMore={stats.hasMoreApplications}
          viewMoreHref="/admin/applications"
        >
          {stats.recentApplications.length === 0 ? (
            <p className="text-subtle mt-2 text-sm">No applications submitted yet.</p>
          ) : (
            <ul className="divide-line mt-1 divide-y">
              {stats.recentApplications.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="text-fg truncate text-[15px] font-medium">
                      {a.user.name ?? "Candidate"}
                    </p>
                    <p className="text-subtle truncate text-xs">
                      {a.job.title} at {a.job.company.name}
                    </p>
                  </div>
                  <StatusPill status={a.status} />
                </li>
              ))}
            </ul>
          )}
        </DashboardPreviewCard>
      </div>

      <DashboardPreviewCard
        title="Latest Round Bookings"
        subtitle="Newest open Qualification round bookings"
        hasMore={hasMoreBookings}
        viewMoreHref="/admin/rounds"
      >
        {latestBookings.rows.length === 0 ? (
          <p className="text-subtle mt-2 text-sm">
            No rounds booked yet. They appear here when a learner books.
          </p>
        ) : (
          <ul className="divide-line mt-1 divide-y">
            {latestBookings.rows.map((b) => (
              <li key={b.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
                <div className="min-w-0 flex-1">
                  <p className="text-fg truncate text-[15px] font-medium">
                    {b.user.name ?? "No name"}{" "}
                    <span className="text-subtle font-normal">· {formatPhone(b.user.phone)}</span>
                  </p>
                  <p className="text-subtle truncate text-xs">
                    {formatIstDay(b.slotAt)}, {formatIstTime(b.slotAt)} ·{" "}
                    {b.centre ? b.centre.name : formatMap[b.mode].title}
                    {b.job ? ` · for ${b.job.title} at ${b.job.company.name}` : ""}
                  </p>
                </div>
                <span className="bg-canvas text-fg rounded-lg px-2.5 py-1 font-mono text-xs font-semibold">
                  {b.passCode}
                </span>
              </li>
            ))}
          </ul>
        )}
      </DashboardPreviewCard>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="mt-6 animate-pulse space-y-6" aria-busy="true" aria-label="Loading dashboard">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="bg-line h-24 rounded-2xl" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="bg-line h-64 rounded-2xl" />
        ))}
      </div>
      <div className="bg-line h-48 rounded-2xl" />
    </div>
  );
}
