import type { Metadata } from "next";
import Link from "@/components/ui/Link";
import { CheckCircle2, FileText, Inbox } from "lucide-react";
import AccountShell from "@/components/account/AccountShell";
import EmptyState from "@/components/account/EmptyState";
import MyJobsTabs from "@/components/account/MyJobsTabs";
import CompanyLogo from "@/components/jobs/CompanyLogo";
import StatusPill from "@/components/applications/StatusPill";
import { requireUser } from "@/lib/auth/session";
import { listMyApplications, passportSlots } from "@/lib/services/applications";
import { APPLICATION_STATUS_HELP } from "@/lib/applications/status";
import { formatIstDate } from "@/lib/qualify/rules";
import { workModeLabel } from "@/lib/format";

export const metadata: Metadata = { title: "Applied | Job Space", robots: { index: false } };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

async function Applications({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser("/applications");
  const sp = await searchParams;
  const justApplied = typeof sp.applied === "string" ? sp.applied : null;

  const [applications, slots] = await Promise.all([
    listMyApplications(user.id),
    passportSlots(user.id),
  ]);
  const left = slots.reduce((sum, s) => sum + Math.max(0, s.applicationsTotal - s.used), 0);
  const sent = applications.find((a) => a.job.id === justApplied);

  return (
    <>
      <MyJobsTabs current="applied" />
      <h1 className="text-fg mt-4 text-[28px] font-bold tracking-tight">Applied</h1>
      <p className="text-subtle mt-1 text-[15px]">
        {slots.length > 0
          ? `${left} ${left === 1 ? "application" : "applications"} left on your passport.`
          : "Every job you apply to shows up here, with each status update."}
      </p>

      {sent && (
        <p
          role="status"
          className="bg-success-soft text-fg mt-5 flex items-start gap-3 rounded-2xl p-4 text-[15px] leading-relaxed"
        >
          <CheckCircle2 size={20} className="text-success mt-0.5 shrink-0" aria-hidden />
          <span>
            <span className="font-semibold">Sent to {sent.job.companyName}.</span> They see your
            profile, resume and passport scores. Status updates show up here.
          </span>
        </p>
      )}

      {applications.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title="No applications yet"
          body="Find a job you like and apply. You'll see when it's reviewed, shortlisted or moved to interview."
          action={{ href: "/jobs", label: "Browse jobs" }}
        />
      ) : (
        <ul className="mt-6 space-y-3">
          {applications.map((a) => (
            <li key={a.id} className="border-line bg-surface rounded-2xl border p-4">
              <div className="flex items-start gap-3">
                <CompanyLogo
                  name={a.job.companyName}
                  color={a.job.logoColor}
                  logoUrl={a.job.logoUrl}
                />
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/jobs/${a.job.id}`}
                    className="text-fg block truncate text-[17px] font-semibold hover:underline"
                  >
                    {a.job.title}
                  </Link>
                  <p className="text-subtle truncate text-[14px]">
                    {[
                      a.job.companyName,
                      a.job.workMode === "REMOTE" ? "Remote" : a.job.city,
                      a.job.workMode === "REMOTE" ? null : workModeLabel(a.job.workMode),
                      a.job.pay,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <StatusPill status={a.status} />
              </div>
              <p className="text-subtle mt-3 text-[14px] leading-relaxed">
                {a.statusNote ?? APPLICATION_STATUS_HELP[a.status]}
              </p>
              <p className="text-subtle border-line mt-3 border-t pt-3 text-[13px]">
                Applied {formatIstDate(a.createdAt)} with {a.hunterId} · Level {a.level}
                {a.statusAt ? ` · Updated ${formatIstDate(a.statusAt)}` : ""}
              </p>
              {a.resumeName && (
                <p className="text-subtle mt-1.5 flex min-w-0 items-center gap-1.5 text-[13px]">
                  <FileText size={14} className="shrink-0" aria-hidden />
                  <span className="truncate">Resume sent: {a.resumeName}</span>
                  <a
                    href={`/profile/resume?application=${encodeURIComponent(a.id)}`}
                    target="_blank"
                    rel="noopener"
                    className="text-accent shrink-0 font-semibold"
                  >
                    View
                  </a>
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default function ApplicationsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <AccountShell>
      <Applications searchParams={searchParams} />
    </AccountShell>
  );
}
