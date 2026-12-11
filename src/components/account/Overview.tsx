import Link from "@/components/ui/Link";
import { Search } from "lucide-react";
import CompanyLogo from "@/components/jobs/CompanyLogo";
import ApplicationProgress from "@/components/applications/ApplicationProgress";
import PassportPanel from "@/components/passport/PassportPanel";
import { PassportSummaryBody } from "@/components/passport/PassportSummary";
import { PassportPhoto } from "@/components/passport/PassportCard";
import type { SessionUser } from "@/lib/auth/session";
import { APPLICATION_STATUS_TONE } from "@/lib/applications/status";
import { listMyApplications } from "@/lib/services/applications";
import { getQualifyState } from "@/lib/services/qualify";
import { getPublishedCmsConfig } from "@/lib/services/cms";
import { sortedLevels } from "@/lib/cms/helpers";
import { buildSamplePassport } from "@/lib/passport/sample";
import {
  formatIstDate,
  formatIstDay,
  formatIstShortDate,
  formatIstTime,
} from "@/lib/qualify/rules";

const panel =
  "bg-surface rounded-xl shadow-[0_0_0_1px_rgb(27_33_36/0.07),0_1px_1px_rgb(27_33_36/0.03),0_2px_3px_rgb(27_33_36/0.03)]";
const raised =
  "bg-surface rounded-xl shadow-[0_0_0_1px_rgb(27_33_36/0.07),0_1px_1px_rgb(27_33_36/0.03),0_4px_8px_-2px_rgb(27_33_36/0.05),0_12px_24px_-12px_rgb(27_33_36/0.1)]";

function greeting(now: Date) {
  const hour = Number(
    new Intl.DateTimeFormat("en-IN", {
      hour: "numeric",
      hourCycle: "h23",
      timeZone: "Asia/Kolkata",
    }).format(now),
  );
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export default async function Overview({ user }: { user: SessionUser }) {
  const [applications, state, cms] = await Promise.all([
    listMyApplications(user.id),
    getQualifyState(user.id),
    getPublishedCmsConfig(),
  ]);
  const now = new Date();
  const levels = sortedLevels(cms.levels);
  const { passport, upcoming, awaitingResult } = state;
  const first = user.name?.trim().split(/\s+/)[0] ?? "";

  const counts = {
    applied: applications.length,
    review: applications.filter((a) => APPLICATION_STATUS_TONE[a.status] === "progress").length,
    selected: applications.filter((a) => a.status === "SELECTED").length,
    notSelected: applications.filter((a) => a.status === "NOT_SELECTED").length,
  };

  const stats = [
    { value: counts.applied, label: "Applied" },
    { value: counts.review, label: "In review" },
    { value: counts.selected, label: "Selected" },
    { value: counts.notSelected, label: "Not selected" },
  ];

  const level = passport ? levels.find((l) => l.level === passport.level) : undefined;
  const shown = passport ?? buildSamplePassport(cms.rules);

  return (
    <div className="flex flex-col gap-6 pt-1">
      <div className="flex items-center justify-between gap-6">
        <div className="flex min-w-0 items-center gap-4">
          <PassportPhoto
            name={user.name ?? first}
            photoUrl={user.photoUrl}
            className="h-[52px] w-[52px] rounded-full text-lg"
          />
          <div className="min-w-0">
            <h2 className="text-fg truncate text-[32px] leading-[1.2] font-semibold tracking-[-0.035em]">
              {greeting(now)}
              {first ? `, ${first}` : ""}
            </h2>
            <p className="text-subtle text-[14px] leading-[22px]">
              Here&rsquo;s where your applications stand.
            </p>
          </div>
        </div>
        <Link
          href="/for-you"
          className={`${panel} text-fg hover:bg-canvas flex h-10 shrink-0 items-center gap-2 px-4 text-[14.5px] font-semibold transition-colors`}
        >
          <Search size={16} strokeWidth={2} aria-hidden />
          Find jobs
        </Link>
      </div>

      <dl className="grid grid-cols-4 gap-3">
        {stats.map((s) => (
          <div key={s.label} className={`${panel} flex flex-col-reverse p-4`}>
            <dt className="text-subtle text-[12px] leading-[18px]">{s.label}</dt>
            <dd className="text-fg text-[26px] leading-6 font-semibold tracking-[-0.03em] tabular-nums">
              {s.value}
            </dd>
          </div>
        ))}
      </dl>

      <div className="grid grid-cols-[minmax(0,1fr)_392px] items-start gap-12">
        <div className="flex flex-col gap-6">
          <section aria-labelledby="recent-heading" className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2
                id="recent-heading"
                className="text-fg text-[20px] leading-7 font-bold tracking-[-0.02em]"
              >
                Recent applications
              </h2>
              {applications.length > 0 && (
                <Link
                  href="/applications"
                  className="text-fg text-[14px] font-semibold hover:underline"
                >
                  View all
                </Link>
              )}
            </div>
            {applications.length === 0 ? (
              <div className={`${raised} px-5 py-6`}>
                <p className="text-fg text-[15px] font-semibold">No applications yet</p>
                <p className="text-subtle mt-1 text-[14px]">
                  Every job you apply to shows up here, with each status update.
                </p>
                <Link
                  href="/for-you"
                  className="text-accent mt-3 inline-block text-[14px] font-semibold"
                >
                  Browse jobs
                </Link>
              </div>
            ) : (
              <ul className={`${raised} divide-line divide-y overflow-hidden`}>
                {applications.slice(0, 3).map((a) => (
                  <li key={a.id}>
                    <Link
                      href={
                        a.status === "NOT_SELECTED" ? `/applications/${a.id}` : `/jobs/${a.job.id}`
                      }
                      className="hover:bg-canvas focus-visible:bg-canvas grid grid-cols-[40px_minmax(0,1fr)_minmax(0,190px)] items-center gap-4 px-[18px] py-4 transition-colors focus-visible:outline-none"
                    >
                      <CompanyLogo
                        name={a.job.companyName}
                        color={a.job.logoColor}
                        logoUrl={a.job.logoUrl}
                        size={40}
                      />
                      <div className="min-w-0">
                        <p className="text-fg line-clamp-2 text-[15px] leading-6 font-semibold">
                          {a.job.title}
                        </p>
                        <p className="text-subtle truncate text-[12px] leading-[18px]">
                          {a.job.companyName} · {formatIstShortDate(a.createdAt, now)}
                        </p>
                      </div>
                      <ApplicationProgress status={a.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <div className="border-line bg-surface flex flex-col gap-3.5 rounded-2xl border px-[18px] py-4">
            {passport ? (
              <PassportSummaryBody passport={passport} level={level} />
            ) : upcoming ? (
              <>
                <p className="text-fg text-[15px] font-semibold">Round booked</p>
                <p className="text-subtle -mt-2.5 text-[13.5px]">
                  {formatIstDay(upcoming.slotAt)}, {formatIstTime(upcoming.slotAt)} IST. Your
                  passport appears here once results are declared.
                </p>
                <Link
                  href={`/qualify/${upcoming.passCode}`}
                  className="text-accent text-[14px] font-semibold"
                >
                  View booking pass
                </Link>
              </>
            ) : awaitingResult ? (
              <>
                <p className="text-fg text-[15px] font-semibold">
                  {cms.content.passport.awaitingResultTitle}
                </p>
                <p className="text-subtle -mt-2.5 text-[13.5px]">
                  Results usually come in 3 to 5 working days. Your passport appears here the moment
                  they&rsquo;re in.
                </p>
                <Link
                  href={`/qualify/${awaitingResult.passCode}/result`}
                  className="bg-fg text-canvas flex h-10 items-center justify-center rounded-xl text-[14.5px] font-semibold"
                >
                  Result
                </Link>
              </>
            ) : (
              <>
                <p className="text-fg text-[15px] font-semibold">No passport yet</p>
                <p className="text-subtle -mt-2.5 text-[13.5px]">
                  {state.nextBookableAt
                    ? `You can book a new round from ${formatIstDate(state.nextBookableAt)}.`
                    : "The passport on the right is a sample. Pass one Qualification round and yours shows your own scores."}
                </p>
                {!state.nextBookableAt && (
                  <Link
                    href="/qualify/book"
                    className="bg-fg text-canvas flex h-10 items-center justify-center rounded-xl text-[14.5px] font-semibold"
                  >
                    {cms.content.passport.unissuedCtaLabel}
                  </Link>
                )}
              </>
            )}
          </div>
        </div>

        <section aria-labelledby="passport-heading" className="flex flex-col gap-3">
          <h2
            id="passport-heading"
            className="text-fg text-[20px] leading-7 font-bold tracking-[-0.02em]"
          >
            Your passport
          </h2>
          <PassportPanel passport={shown} sample={!passport} levels={levels} />
        </section>
      </div>
    </div>
  );
}
