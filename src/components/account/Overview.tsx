import Link from "@/components/ui/Link";
import { ArrowRight, Search } from "lucide-react";
import CompanyLogo from "@/components/jobs/CompanyLogo";
import ApplicationProgress from "@/components/applications/ApplicationProgress";
import PassportPanel from "@/components/passport/PassportPanel";
import PassportStack, { PassportSummaryBody } from "@/components/passport/PassportStack";
import { PassportPhoto } from "@/components/passport/PassportCard";
import type { SessionUser } from "@/lib/auth/session";
import {
  APPLICATION_STATUS_HELP,
  APPLICATION_STATUS_TONE,
  type ApplicationStatusValue,
} from "@/lib/applications/status";
import { listMyApplications, type MyApplication } from "@/lib/services/applications";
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

type Next = { title: string; body: string; href: string; action: string };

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

type FeaturedStatus = Exclude<ApplicationStatusValue, "NOT_SELECTED">;

const STATUS_TITLE: Record<FeaturedStatus, (company: string) => string> = {
  APPLIED: (c) => `Your application to ${c} is sent`,
  IN_REVIEW: (c) => `${c} is reviewing your application`,
  SHORTLISTED: (c) => `${c} shortlisted you`,
  INTERVIEW: (c) => `${c} wants to interview you`,
  SELECTED: (c) => `${c} selected you`,
};

/**
 * The application that most needs the learner: the furthest along wins (selected, then
 * interview, shortlisted, in review, applied), the most recent update breaks a tie. A
 * "Not selected" is never featured here; it shows in the counts and on Applications.
 */
const FEATURE_ORDER: FeaturedStatus[] = [
  "SELECTED",
  "INTERVIEW",
  "SHORTLISTED",
  "IN_REVIEW",
  "APPLIED",
];

function featuredApplication(applications: MyApplication[]) {
  const updatedAt = (a: MyApplication) => (a.statusAt ?? a.createdAt).getTime();
  for (const status of FEATURE_ORDER) {
    const matches = applications.filter((a) => a.status === status);
    if (matches.length > 0) {
      const pick = matches.reduce((best, a) => (updatedAt(a) > updatedAt(best) ? a : best));
      return { app: pick, status };
    }
  }
  return null;
}

function NextUp({ next }: { next: Next }) {
  return (
    <div className={`${raised} relative flex items-center gap-4 overflow-hidden p-5`}>
      <span aria-hidden className="bg-accent absolute inset-y-0 left-0 w-[3px]" />
      <span className="bg-accent-soft text-accent grid h-10 w-10 shrink-0 place-items-center rounded-[10px]">
        <ArrowRight size={18} aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-fg truncate text-[15px] leading-6 font-bold">{next.title}</p>
        <p className="text-subtle truncate text-[14px] leading-[22px]">{next.body}</p>
      </div>
      <Link
        href={next.href}
        className="bg-ink text-ink-fg flex h-[34px] shrink-0 items-center rounded-[9px] px-3 text-[13.5px] font-semibold shadow-[inset_0_1px_0_rgb(255_255_255/0.12)] transition-opacity hover:opacity-90"
      >
        {next.action}
      </Link>
    </div>
  );
}

export default async function Overview({
  user,
  profileComplete,
}: {
  user: SessionUser;
  profileComplete: boolean;
}) {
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

  const featured = featuredApplication(applications);
  let next: Next;
  if (upcoming) {
    next = {
      title: `Your Level ${upcoming.targetLevel} round is on ${formatIstDay(upcoming.slotAt)}, ${formatIstTime(upcoming.slotAt)}`,
      body:
        upcoming.mode === "CENTRE" && upcoming.centre
          ? `At ${upcoming.centre.name}. Bring your booking pass.`
          : "Online. The link opens on your booking pass.",
      href: `/qualify/${upcoming.passCode}`,
      action: "View pass",
    };
  } else if (!user.profileDone) {
    next = {
      title: "Finish setting up your profile",
      body: "Add your resume, then you can book rounds and apply.",
      href: "/profile/career",
      action: "Finish",
    };
  } else if (!profileComplete) {
    next = {
      title: "Finish your profile",
      body: "Companies see it with every application you send.",
      href: "/profile/edit",
      action: "Finish",
    };
  } else if (awaitingResult) {
    next = {
      title: "Your round result is on its way",
      body: "Results usually come in 3 to 5 working days.",
      href: "/passport",
      action: "View",
    };
  } else if (featured) {
    next = {
      title: STATUS_TITLE[featured.status](featured.app.job.companyName),
      body: APPLICATION_STATUS_HELP[featured.status],
      href: `/jobs/${featured.app.job.id}`,
      action: "View",
    };
  } else if (passport) {
    next = {
      title: "Apply with your passport",
      body: `${passport.applicationsLeft} of ${passport.applicationsTotal} applications left, valid to ${passport.validTo}.`,
      href: "/for-you",
      action: "Find jobs",
    };
  } else {
    next = state.nextBookableAt
      ? {
          title: "Book your next round",
          body: `You can book a new round from ${formatIstDate(state.nextBookableAt)}.`,
          href: "/passport",
          action: "View",
        }
      : {
          title: "Get your passport",
          body: "Pass one Qualification round, then apply with proof.",
          href: "/qualify/book",
          action: "Book",
        };
  }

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
              Here&rsquo;s what needs you next.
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

      <NextUp next={next} />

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
                    href={`/jobs/${a.job.id}`}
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

        <section aria-labelledby="passport-heading" className="flex flex-col gap-3">
          <h2
            id="passport-heading"
            className="text-fg text-[20px] leading-7 font-bold tracking-[-0.02em]"
          >
            Your passport
          </h2>
          <PassportStack className="mb-6">
            <PassportPanel passport={shown} sample={!passport} levels={levels} />
          </PassportStack>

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
              </>
            ) : (
              <>
                <p className="text-fg text-[15px] font-semibold">This is a sample</p>
                <p className="text-subtle -mt-2.5 text-[13.5px]">
                  {state.nextBookableAt
                    ? `You can book a new round from ${formatIstDate(state.nextBookableAt)}.`
                    : "Pass one Qualification round and yours shows your own scores."}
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
        </section>
      </div>
    </div>
  );
}
