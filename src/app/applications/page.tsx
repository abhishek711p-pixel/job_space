import { jobPath } from "@/lib/jobs/paths";
import type { Metadata } from "next";
import Link from "@/components/ui/Link";
import { ArrowRight, Inbox, RotateCcw } from "lucide-react";
import Notice from "@/components/ui/Notice";
import AccountShell from "@/components/account/AccountShell";
import EmptyState from "@/components/account/EmptyState";
import CompanyLogo from "@/components/jobs/CompanyLogo";
import StatusPill from "@/components/applications/StatusPill";
import ApplicationProgress from "@/components/applications/ApplicationProgress";
import { requireUser } from "@/lib/auth/session";
import { listMyApplications, passportSlots } from "@/lib/services/applications";
import { formatIstDate, formatIstShortDate } from "@/lib/qualify/rules";
import { getQualifyState } from "@/lib/services/qualify";
import { getPublishedCmsConfig } from "@/lib/services/cms";
import { workModeLabel } from "@/lib/format";

export const metadata: Metadata = { title: "Applied | Job Space", robots: { index: false } };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

async function Applications({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser("/applications");
  const sp = await searchParams;
  const justApplied = typeof sp.applied === "string" ? sp.applied : null;

  const [applications, slots, cms, qualify] = await Promise.all([
    listMyApplications(user.id),
    passportSlots(user.id),
    getPublishedCmsConfig(),
    getQualifyState(user.id),
  ]);
  const left = slots.reduce((sum, s) => sum + Math.max(0, s.applicationsTotal - s.used), 0);
  // Every application on the passport is used: a new round gives fresh ones.
  const usedUp = slots.length > 0 && left === 0;
  const pendingRound = qualify.upcoming ?? qualify.awaitingResult;
  const cooldown = !pendingRound ? qualify.nextBookableAt : null;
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

      {usedUp && (
        <section className="border-line bg-surface mt-4 flex items-start gap-3 rounded-2xl border p-4">
          <span className="bg-accent-soft text-accent grid h-10 w-10 shrink-0 place-items-center rounded-xl">
            <RotateCcw size={19} aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-fg text-[16px] font-semibold">
              {pendingRound
                ? "Your new round is booked"
                : cooldown
                  ? "Your next round is locked"
                  : "Take a new round to apply again"}
            </p>
            <p className="text-subtle mt-0.5 text-[14px]">
              {pendingRound
                ? "Your fresh applications come with its result."
                : cooldown
                  ? `You've used every application on your passport. You can book your next round from ${formatIstDate(cooldown)}.`
                  : "You've used every application on your passport."}
            </p>
            {!cooldown && (
              <Link
                href={pendingRound ? `/qualify/${pendingRound.passCode}` : "/qualify/book"}
                className="bg-fg text-canvas mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-[15px] font-semibold"
              >
                {pendingRound ? "View your round" : "Book a new round"}
                <ArrowRight size={16} aria-hidden />
              </Link>
            )}
          </div>
        </section>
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
                  href={a.status === "NOT_SELECTED" ? `/applications/${a.id}` : jobPath(a.job)}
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
                      {a.job.companyName} {formatIstShortDate(a.createdAt)}
                    </p>
                  </div>
                  <ApplicationProgress status={a.status} className="w-44 shrink-0 lg:w-52" />
                </Link>
              </li>
            ))}
          </ul>

          {/* Phones: just the job and its status; the whole card opens the job's journey. */}
          <ul className="mt-6 space-y-3 md:hidden">
            {applications.map((a) => (
              <li key={a.id}>
                <Link
                  href={a.status === "NOT_SELECTED" ? `/applications/${a.id}` : jobPath(a.job)}
                  className="border-line bg-surface hover:bg-canvas flex items-start gap-3 rounded-2xl border p-4 transition-colors"
                >
                  <CompanyLogo
                    name={a.job.companyName}
                    color={a.job.logoColor}
                    logoUrl={a.job.logoUrl}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-fg truncate text-[17px] font-semibold">{a.job.title}</p>
                    <p className="text-subtle truncate text-[14px]">
                      {[
                        a.job.companyName,
                        a.job.workMode === "REMOTE" ? "Remote" : a.job.city,
                        a.job.workMode === "REMOTE" ? null : workModeLabel(a.job.workMode),
                        a.job.pay,
                      ]
                        .filter(Boolean)
                        .join(" ")}
                    </p>
                  </div>
                  <StatusPill status={a.status} />
                </Link>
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
    <AccountShell desktopBack={false}>
      <Applications searchParams={searchParams} />
    </AccountShell>
  );
}
