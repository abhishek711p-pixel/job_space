import type { Metadata } from "next";
import Link from "@/components/ui/Link";
import { FileText, Inbox } from "lucide-react";
import Notice from "@/components/ui/Notice";
import AccountShell from "@/components/account/AccountShell";
import EmptyState from "@/components/account/EmptyState";
import CompanyLogo from "@/components/jobs/CompanyLogo";
import StatusPill from "@/components/applications/StatusPill";
import ApplicationProgress from "@/components/applications/ApplicationProgress";
import { requireUser } from "@/lib/auth/session";
import { listMyApplications, passportSlots } from "@/lib/services/applications";
import { formatIstDate, formatIstShortDate } from "@/lib/qualify/rules";
import { getPublishedCmsConfig } from "@/lib/services/cms";
import { workModeLabel } from "@/lib/format";

export const metadata: Metadata = { title: "Applied | Job Space", robots: { index: false } };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

async function Applications({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser("/applications");
  const sp = await searchParams;
  const justApplied = typeof sp.applied === "string" ? sp.applied : null;

  const [applications, slots, cms] = await Promise.all([
    listMyApplications(user.id),
    passportSlots(user.id),
    getPublishedCmsConfig(),
  ]);
  const left = slots.reduce((sum, s) => sum + Math.max(0, s.applicationsTotal - s.used), 0);
  const sent = applications.find((a) => a.job.id === justApplied);
  const copy = cms.content.jobs;

  return (
    <>
      <h1 className="text-fg mt-4 text-[28px] font-bold tracking-tight">{copy.appliedTitle}</h1>
      <p className="text-subtle mt-1 text-[15px]">
        {slots.length > 0
          ? `${left} ${left === 1 ? "application" : "applications"} left on your passport.`
          : "Every job you apply to shows up here, with each status update."}
      </p>

      {sent && (
        <Notice clearParam="applied" className="mt-4">
          <span className="font-semibold">Applied to {sent.job.companyName}.</span>{" "}
          {copy.appliedSentBannerBody}
        </Notice>
      )}

      {applications.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title={copy.appliedEmptyTitle}
          body={copy.appliedEmptyBody}
          action={{ href: "/jobs", label: "Browse jobs" }}
        />
      ) : (
        <>
          {/* Desktop: one list, status and progress on the right. */}
          <ul className="border-line bg-surface divide-line mt-6 hidden divide-y overflow-hidden rounded-2xl border shadow-[0_1px_2px_rgb(0_0_0/0.04)] md:block">
            {applications.map((a) => (
              <li key={a.id}>
                <Link
                  href={`/jobs/${a.job.id}`}
                  className="hover:bg-canvas focus-visible:bg-canvas flex items-center gap-4 px-6 py-5 transition-colors focus-visible:outline-none"
                >
                  <CompanyLogo
                    name={a.job.companyName}
                    color={a.job.logoColor}
                    logoUrl={a.job.logoUrl}
                    size={44}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-fg truncate text-[17px] font-semibold">{a.job.title}</p>
                    <p className="text-subtle mt-0.5 truncate text-[14px]">
                      {a.job.companyName} · {formatIstShortDate(a.createdAt)}
                    </p>
                  </div>
                  <ApplicationProgress status={a.status} className="w-44 shrink-0 lg:w-52" />
                </Link>
              </li>
            ))}
          </ul>

          <ul className="mt-6 space-y-3 md:hidden">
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
                  {a.statusNote ?? copy.statusHelp[a.status]}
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
        </>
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
