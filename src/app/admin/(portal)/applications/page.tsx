import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "@/components/ui/Link";
import { connection } from "next/server";
import { Download, Inbox } from "lucide-react";
import { requireAdmin } from "@/lib/admin/auth";
import ApplicationStatusForm from "@/components/admin/ApplicationStatusForm";
import StatusPill from "@/components/applications/StatusPill";
import { jobsWithApplications, listApplicationsForAdmin } from "@/lib/services/applications";
import {
  APPLICATION_STATUSES,
  APPLICATION_STATUS_LABELS,
  isApplicationStatus,
} from "@/lib/applications/status";
import { formatIstDate } from "@/lib/qualify/rules";

export const metadata: Metadata = { title: "Applications · Admin · Job Space" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function one(value: string | string[] | undefined): string | undefined {
  return typeof value === "string" && value ? value : undefined;
}

function hrefWith(params: { job?: string; status?: string; page?: number }) {
  const q = new URLSearchParams();
  if (params.job) q.set("job", params.job);
  if (params.status) q.set("status", params.status);
  if (params.page && params.page > 1) q.set("page", String(params.page));
  const s = q.toString();
  return `/admin/applications${s ? `?${s}` : ""}`;
}

function formatPhone(e164: string): string {
  const m = /^\+91(\d{5})(\d{5})$/.exec(e164);
  return m ? `+91 ${m[1]} ${m[2]}` : e164;
}

export default function AdminApplicationsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <h1 className="text-fg text-[28px] font-bold tracking-tight">Applications</h1>
      <p className="text-subtle mt-1 text-[15px]">
        Every application sent with a passport. Set the status; the candidate sees it in Applied.
      </p>
      <Suspense fallback={<div className="bg-line mt-6 h-96 animate-pulse rounded-2xl" />}>
        <ApplicationsTable searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function ApplicationsTable({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  await requireAdmin("/admin/applications");
  const sp = await searchParams;
  const jobId = one(sp.job);
  const rawStatus = one(sp.status);
  const status = isApplicationStatus(rawStatus) ? rawStatus : undefined;
  const page = Math.max(1, Number(one(sp.page)) || 1);

  const [{ rows, total, pages, page: current }, jobs] = await Promise.all([
    listApplicationsForAdmin({ jobId, status, page }),
    jobsWithApplications(),
  ]);
  const jobName = jobs.find((j) => j.id === jobId);

  return (
    <>
      <nav aria-label="Status" className="mt-6 flex flex-wrap gap-2">
        {[undefined, ...APPLICATION_STATUSES].map((s) => {
          const on = s === status;
          return (
            <Link
              key={s ?? "all"}
              href={hrefWith({ job: jobId, status: s })}
              aria-current={on ? "page" : undefined}
              className={`rounded-full border px-3.5 py-1.5 text-sm font-medium ${
                on
                  ? "border-fg bg-fg text-canvas"
                  : "border-line bg-surface text-fg hover:bg-canvas"
              }`}
            >
              {s ? APPLICATION_STATUS_LABELS[s] : "All"}
            </Link>
          );
        })}
      </nav>

      {jobs.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-subtle">Job:</span>
          <Link
            href={hrefWith({ status })}
            className={`rounded-lg px-2.5 py-1 ${!jobId ? "bg-canvas text-fg font-semibold" : "text-subtle hover:text-fg"}`}
          >
            All jobs
          </Link>
          {jobs.map((j) => (
            <Link
              key={j.id}
              href={hrefWith({ job: j.id, status })}
              className={`rounded-lg px-2.5 py-1 ${j.id === jobId ? "bg-canvas text-fg font-semibold" : "text-subtle hover:text-fg"}`}
            >
              {j.title} · {j.company.name}
            </Link>
          ))}
        </div>
      )}

      <p className="text-subtle mt-5 text-sm">
        {total} {total === 1 ? "application" : "applications"}
        {jobName ? ` for ${jobName.title}` : ""}
      </p>

      {rows.length === 0 ? (
        <div className="border-line bg-surface mt-4 rounded-2xl border p-10 text-center">
          <Inbox size={24} className="text-subtle mx-auto" aria-hidden />
          <p className="text-fg mt-3 font-semibold">No applications here yet</p>
        </div>
      ) : (
        <ul className="mt-4 space-y-3">
          {rows.map((a) => {
            const profile = a.user.profile;
            const hasResume = Boolean(profile?.resumeName);
            return (
              <li
                key={a.id}
                className="border-line bg-surface grid gap-4 rounded-2xl border p-4 md:grid-cols-[minmax(0,1fr)_280px]"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-fg text-[16px] font-semibold">{a.user.name ?? "No name"}</p>
                    <StatusPill status={a.status} />
                  </div>
                  <p className="text-subtle mt-0.5 text-sm">
                    {[formatPhone(a.user.phone), a.user.email, a.user.city]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  <p className="text-fg mt-2 text-sm">
                    <span className="font-mono">{a.hunterId}</span> · Level {a.level} · {a.score}% ·
                    applied to <span className="font-semibold">{a.job.title}</span> at{" "}
                    {a.job.company.name} (Level {a.job.level} job) on {formatIstDate(a.createdAt)}
                  </p>
                  {profile && (
                    <p className="text-subtle mt-1 text-sm">
                      {[
                        profile.targetRole,
                        profile.totalExpYears != null
                          ? `${profile.totalExpYears} yrs experience`
                          : null,
                        profile.skills.slice(0, 8).join(", "),
                        profile.codingScore != null
                          ? `LineupX coding score ${profile.codingScore}`
                          : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  )}
                  {a.note && (
                    <p className="bg-canvas text-fg mt-2 rounded-lg p-2.5 text-sm whitespace-pre-line">
                      {a.note}
                    </p>
                  )}
                  {hasResume ? (
                    <a
                      href={`/admin/applications/${a.id}/resume`}
                      className="text-accent mt-2 inline-flex items-center gap-1.5 text-sm font-semibold"
                    >
                      <Download size={15} aria-hidden />
                      Resume ({profile?.resumeName})
                    </a>
                  ) : (
                    <p className="text-subtle mt-2 text-sm">No resume uploaded</p>
                  )}
                </div>
                <ApplicationStatusForm id={a.id} status={a.status} note={a.statusNote} />
              </li>
            );
          })}
        </ul>
      )}

      {pages > 1 && (
        <div className="mt-6 flex items-center justify-between text-sm">
          {current > 1 ? (
            <Link
              href={hrefWith({ job: jobId, status, page: current - 1 })}
              className="text-fg font-semibold"
            >
              Previous
            </Link>
          ) : (
            <span />
          )}
          <span className="text-subtle">
            Page {current} of {pages}
          </span>
          {current < pages ? (
            <Link
              href={hrefWith({ job: jobId, status, page: current + 1 })}
              className="text-fg font-semibold"
            >
              Next
            </Link>
          ) : (
            <span />
          )}
        </div>
      )}
    </>
  );
}
