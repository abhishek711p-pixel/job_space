import Link from "@/components/ui/Link";
import FaqList from "@/components/recruiters/FaqList";
import PassportSectionLink from "@/components/recruiters/PassportSectionLink";
import { BadgeCheck, Bookmark, Check, Inbox, RotateCcw, Search, ShieldCheck } from "lucide-react";
import SectionTitle from "./SectionTitle";
import PassportPromoPill from "@/components/landing/PassportPromoPill";
import SearchBar from "@/components/landing/SearchBar";
import CompanyLogo from "@/components/jobs/CompanyLogo";
import { buildJobCardView, type JobCardData } from "@/lib/jobs/card";
import { passMarkLabel, passMarkShort } from "@/lib/constants";
import { DEFAULT_CMS_CONFIG } from "@/lib/cms/defaults";
import { formatCmsTemplate, sortedLevels } from "@/lib/cms/helpers";
import type { CmsConfig, CmsContentConfig, CmsLevelConfig } from "@/lib/cms/types";

export function RecruiterHero({
  totalJobs,
  cities,
  copy = DEFAULT_CMS_CONFIG.content.hero,
}: {
  totalJobs: number;
  cities: string[];
  copy?: CmsContentConfig["hero"];
}) {
  return (
    <section className="mx-auto max-w-6xl px-4 pt-4 pb-6 md:px-6 md:pt-14">
      <PassportPromoPill compact visible={copy.promoPillVisible} text={copy.promoPillText} />

      <h1 className="text-fg mt-5 max-w-4xl text-[34px] leading-[1.08] font-bold tracking-[-0.035em] md:text-6xl">
        {copy.headlinePrimary} <span className="text-muted">{copy.headlineSecondary}</span>
      </h1>

      <div className="mt-6 md:mt-10 md:max-w-4xl">
        <SearchBar initialCount={totalJobs} cities={cities} variant="card" />
      </div>
    </section>
  );
}

const PREVIEW_NAV = [
  { href: "/jobs", label: "All jobs", icon: Search },
  { href: "/saved", label: "Saved", icon: Bookmark },
  { href: "/applications", label: "Applications", icon: Inbox },
];

export function JobsPreview({
  jobs,
  total,
  levels,
}: {
  jobs: JobCardData[];
  total: number;
  levels?: readonly CmsLevelConfig[];
}) {
  const first = jobs[0];
  if (!first) return null;
  const fadeLast = jobs.length > 3;
  const firstView = buildJobCardView(first, { showFullTime: false, levels });
  const firstPay = firstView.pay
    ? `${firstView.pay.primary}${firstView.pay.unit ?? ""}`
    : firstView.noPayLabel;

  return (
    <section
      aria-label="Newest jobs"
      className="border-line bg-surface relative overflow-hidden rounded-2xl border shadow-[0_18px_48px_-24px_rgb(0_0_0/0.22)]"
    >
      <div className="border-line bg-canvas flex items-center gap-3 border-b px-4 py-3">
        <span className="flex gap-1.5" aria-hidden>
          <span className="bg-line h-2.5 w-2.5 rounded-full" />
          <span className="bg-line h-2.5 w-2.5 rounded-full" />
          <span className="bg-line h-2.5 w-2.5 rounded-full" />
        </span>
        <span className="text-subtle text-[13px] font-medium">
          Jobs / <span className="text-fg">All</span>
        </span>
      </div>

      <div className="md:grid md:grid-cols-[170px_minmax(0,1fr)] lg:grid-cols-[170px_minmax(0,1fr)_280px]">
        <nav
          aria-label="Jobs sections"
          className="border-line hidden space-y-1 border-r p-2 md:block"
        >
          {PREVIEW_NAV.map(({ href, label, icon: Icon }, i) => (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-2 rounded-lg px-3 py-2 text-[14px] font-medium transition-colors ${
                i === 0 ? "bg-canvas text-fg" : "text-subtle hover:text-fg"
              }`}
            >
              <Icon size={15} aria-hidden />
              {label}
              {i === 0 && (
                <span className="text-subtle ml-auto text-[12px]">
                  {total.toLocaleString("en-IN")}
                </span>
              )}
            </Link>
          ))}
        </nav>

        <div className="lg:border-line min-w-0 lg:border-r">
          <div className="border-line flex items-baseline justify-between gap-3 px-4 pt-3.5 pb-1 md:border-b md:py-2.5">
            <p className="text-fg text-[15px] font-semibold md:text-[13px]">
              {total.toLocaleString("en-IN")} jobs{" "}
              <span className="text-subtle font-normal">· newest first</span>
            </p>
            <p className="text-subtle shrink-0 text-[13px]">Type above to filter</p>
          </div>
          <ul className="divide-line divide-y">
            {jobs.map((job, i) => {
              const view = buildJobCardView(job, { showFullTime: false, levels });
              const pay = view.pay ? `${view.pay.primary}${view.pay.unit ?? ""}` : "Not disclosed";
              return (
                <li
                  key={job.id}
                  className={`${fadeLast && i === jobs.length - 1 ? "opacity-45 md:opacity-100" : ""} ${
                    i === 0 ? "lg:bg-accent-soft/60" : ""
                  }`}
                >
                  <Link
                    href={`/jobs/${job.id}`}
                    className="hover:bg-canvas flex items-center gap-3 px-4 py-3 transition-colors"
                  >
                    <CompanyLogo
                      name={job.companyName}
                      color={job.logoColor}
                      logoUrl={job.logoUrl}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="text-fg block truncate text-[15px] font-semibold">
                        {job.title}
                      </span>
                      <span className="text-subtle block truncate text-[13px]">
                        {job.companyName} · {view.meta}
                      </span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="text-fg block text-[14px] font-semibold">{pay}</span>
                      <span className="text-subtle block text-[12px]">{view.postedLabel}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="hidden space-y-4 p-5 lg:block">
          <div className="flex items-center gap-3">
            <CompanyLogo name={first.companyName} color={first.logoColor} logoUrl={first.logoUrl} />
            <div className="min-w-0">
              <p className="text-fg truncate text-[15px] font-semibold">{first.title}</p>
              <p className="text-subtle truncate text-[13px]">{first.companyName}</p>
            </div>
          </div>
          <p className="text-subtle text-[13px]">{firstView.meta}</p>
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-subtle text-[13px]">Salary</span>
            <span className="text-fg text-[17px] font-bold">{firstPay}</span>
          </div>
          <p className="border-line bg-canvas text-subtle flex gap-2 rounded-xl border p-3 text-[13px] leading-snug">
            <ShieldCheck size={16} className="text-accent mt-0.5 shrink-0" aria-hidden />
            <span>
              <span className="text-fg font-semibold">{firstView.levelLabel}.</span>{" "}
              {firstView.qualifyLabel}, then apply with your passport.
            </span>
          </p>
          <Link
            href={`/jobs/${first.id}`}
            className="border-line text-fg hover:bg-canvas block rounded-xl border py-2.5 text-center text-[14px] font-semibold transition-colors"
          >
            View job
          </Link>
        </div>
      </div>
    </section>
  );
}

const VALUE_ICONS = [Search, BadgeCheck, RotateCcw] as const;

export function ValueProps({ cms = DEFAULT_CMS_CONFIG }: { cms?: CmsConfig }) {
  return (
    <ul className="divide-line border-line mt-10 grid grid-cols-1 gap-6 md:mt-8 md:grid-cols-3 md:gap-0 md:divide-x md:border-y [&>*]:min-w-0">
      {cms.content.recruiters.valueProps.map(({ title, text }, i) => {
        const Icon = VALUE_ICONS[i] ?? BadgeCheck;
        return (
          <li key={title} className="flex gap-4 md:p-6">
            <span className="bg-accent-soft text-accent grid h-11 w-11 shrink-0 place-items-center rounded-xl md:h-10 md:w-10">
              <Icon size={20} aria-hidden />
            </span>
            <span>
              <span className="text-fg block text-[17px] font-semibold md:text-[15px]">
                {title}
              </span>
              <span className="text-subtle mt-1 block text-[15px] leading-relaxed md:text-[14px]">
                {formatCmsTemplate(text, cms)}
              </span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export function LevelsTable({ cms = DEFAULT_CMS_CONFIG }: { cms?: CmsConfig }) {
  const levels = sortedLevels(cms.levels);
  const copy = cms.content.recruiters;
  const apps = String(cms.rules.applicationsPerPassport);
  const rows: { label: string; values: string[] }[] = [
    { label: "Roles", values: levels.map((l) => l.rolesSummary) },
    { label: "Pay", values: levels.map((l) => l.salaryLabel) },
    { label: "Internship stipend", values: levels.map((l) => l.stipendLabel) },
    { label: "Partner drives", values: levels.map((l) => l.drivesLabel) },
    { label: "Where you qualify", values: levels.map((l) => l.where) },
    { label: "Applica\u00ADtions", values: levels.map(() => apps) },
  ];
  const passSummary = levels
    .map(
      (l) =>
        `${passMarkLabel(l.level, levels)}${l.online ? "" : " at a PW centre"} for Level ${l.level}`,
    )
    .join(", ");

  return (
    <section aria-labelledby="levels-heading" className="mt-16">
      <SectionTitle id="levels-heading" title={copy.levelsTitle} rest={copy.levelsRest} />
      <p className="text-subtle mt-3 text-[16px] leading-relaxed">
        The job sets the level. A round passes with {passSummary}. Every passport lasts{" "}
        {cms.rules.passportValidMonths} months.
      </p>

      <div className="border-line bg-surface mt-6 rounded-2xl border">
        <table className="w-full table-fixed text-left">
          <caption className="sr-only">What each level lets you apply to</caption>
          <colgroup>
            <col className="w-[22%] md:w-[25%]" />
            {levels.map((l) => (
              <col key={l.level} />
            ))}
          </colgroup>
          <thead>
            <tr className="border-line border-b">
              <td />
              {levels.map((l, idx) => {
                const topTier = idx === levels.length - 1;
                return (
                  <th
                    key={l.level}
                    scope="col"
                    className={`px-1.5 py-3 align-top md:px-4 ${topTier ? "bg-accent-soft rounded-tr-2xl" : ""}`}
                  >
                    <span className="text-fg block text-[14px] font-bold md:text-[16px]">
                      Level {l.level}
                    </span>
                    <span className="text-subtle block text-[12px] font-semibold md:text-[14px]">
                      {l.name}
                    </span>
                    <span
                      className={`text-accent mt-2 inline-flex rounded-full px-2 py-0.5 text-[12px] font-semibold whitespace-nowrap md:text-[13px] ${
                        topTier ? "bg-surface" : "bg-accent-soft"
                      }`}
                    >
                      {passMarkShort(l.level, levels)}
                    </span>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-line divide-y">
            {rows.map((row, r) => (
              <tr key={row.label}>
                <th
                  scope="row"
                  className="text-subtle px-2 py-3 align-top text-[12px] font-semibold md:px-4 md:text-[14px]"
                >
                  {row.label}
                </th>
                {row.values.map((v, i) => {
                  const topTier = i === levels.length - 1;
                  return (
                    <td
                      key={i}
                      className={`text-fg px-1.5 py-3 align-top text-[13px] leading-snug md:px-4 md:text-[15px] ${
                        topTier ? "bg-accent-soft font-semibold" : ""
                      } ${topTier && r === rows.length - 1 ? "rounded-br-2xl" : ""}`}
                    >
                      {v}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function HiringCard({ cms = DEFAULT_CMS_CONFIG }: { cms?: CmsConfig }) {
  const copy = cms.content.recruiters;
  const levels = sortedLevels(cms.levels);
  const onlineLevels = levels.filter((l) => l.online);
  const centreLevels = levels.filter((l) => !l.online);
  const onlineSummary =
    onlineLevels.length > 0
      ? [
          `Level ${onlineLevels.map((l) => l.level).join(" & ")}`,
          `${onlineLevels[0]!.minScore}%+ pass · Online`,
        ]
      : ["Online rounds", "Available on request"];
  const centreSummary =
    centreLevels.length > 0
      ? [
          `Level ${centreLevels.map((l) => l.level).join(" & ")}`,
          `${passMarkLabel(centreLevels[0]!.level, levels)} · PW centre`,
        ]
      : [
          `Top Level ${levels[levels.length - 1]?.level ?? 3}`,
          `${passMarkLabel(levels[levels.length - 1]?.level ?? 3, levels)} pass`,
        ];

  return (
    <section
      id="recruiters"
      aria-labelledby="hiring-heading"
      className="bg-ink text-ink-fg mt-16 scroll-mt-24 rounded-3xl p-5 md:p-10 lg:grid lg:grid-cols-[1.05fr_1.15fr] lg:items-center lg:gap-10"
    >
      <div>
        <SectionTitle id="hiring-heading" title={copy.hiringTitle} rest={copy.hiringRest} dark />
        <p className="text-ink-fg/80 mt-3 text-[16px] leading-relaxed">
          {formatCmsTemplate(copy.hiringBody, cms)}
        </p>

        <ul className="mt-6 space-y-4">
          {copy.hiringPoints.map((item) => (
            <li key={item.title} className="flex gap-3">
              <span className="bg-accent/20 text-accent mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full">
                <Check size={14} aria-hidden />
              </span>
              <div>
                <p className="text-ink-fg text-[15px] font-semibold">{item.title}</p>
                <p className="text-ink-fg/70 mt-0.5 text-[14px] leading-relaxed">
                  {formatCmsTemplate(item.detail, cms)}
                </p>
              </div>
            </li>
          ))}
        </ul>

        <dl className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {[onlineSummary, centreSummary, ["Verification", "Check any Hunter ID"]].map(
            ([label, val]) => (
              <div
                key={label}
                className="rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5"
              >
                <dt className="text-ink-fg/55 text-[11px] font-semibold tracking-[0.08em] uppercase">
                  {label}
                </dt>
                <dd className="text-ink-fg mt-0.5 text-[14px] font-semibold">{val}</dd>
              </div>
            ),
          )}
        </dl>
      </div>
      <HiringMockPanel cms={cms} />
    </section>
  );
}

const SAMPLE_SHORTLIST = [
  {
    initials: "RM",
    name: "Riya Menon",
    hunterId: "HNT-FE-26-2194",
    level: 3,
    score: 88,
    skills: "4 of 4 skills",
    highlights: "UI engineering 90 · Problem solving 86 · Resume PDF",
    stage: "Interview",
    tone: "bg-accent text-white",
  },
  {
    initials: "KN",
    name: "Kabir Nair",
    hunterId: "HNT-FE-26-1840",
    level: 2,
    score: 76,
    skills: "3 of 4 skills",
    highlights: "JS & logic 79 · Role skills 75 · Resume PDF",
    stage: "Shortlisted",
    tone: "bg-success/25 text-white",
  },
  {
    initials: "SV",
    name: "Sneha Verma",
    hunterId: "HNT-FE-26-3012",
    level: 2,
    score: 64,
    skills: "3 of 4 skills",
    highlights: "Communication 72 · Aptitude 66 · Resume PDF",
    stage: "In review",
    tone: "bg-white/10 text-white/85",
  },
] as const;

const BUNDLE_ITEMS = [
  "Verified Hunter ID",
  "Area-wise breakdown",
  "Locked resume PDF",
  "Stage tracking",
] as const;

function HiringMockPanel({ cms }: { cms: CmsConfig }) {
  const l2 = sortedLevels(cms.levels)[1] ?? cms.levels[0]!;
  return (
    <div className="mt-8 w-full lg:mt-0">
      <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 md:p-5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-ink-fg/55 text-[12px] font-semibold tracking-[0.12em] uppercase">
            Employer shortlist view
          </p>
        </div>

        <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2 border-b border-white/10 pb-3">
          <div>
            <p className="text-ink-fg text-[16px] font-bold">
              Frontend Engineer · Level {l2.level}
            </p>
            <p className="text-ink-fg/65 text-[13px]">
              Pass mark {passMarkLabel(l2.level, cms.levels)} · {l2.salaryLabel}
            </p>
          </div>
          <span className="text-ink-fg/70 text-[12px] font-medium">3 verified applicants</span>
        </div>

        <ul className="mt-3 divide-y divide-white/10">
          {SAMPLE_SHORTLIST.map((c) => (
            <li key={c.hunterId} className="py-3 first:pt-1 last:pb-1">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/10 text-[13px] font-bold text-white">
                    {c.initials}
                  </span>
                  <div className="min-w-0">
                    <p className="text-ink-fg truncate text-[15px] font-semibold">{c.name}</p>
                    <p className="text-ink-fg/60 truncate font-mono text-[12px]">
                      {c.hunterId} · Level {c.level} · {c.score}%
                    </p>
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${c.tone}`}
                >
                  {c.stage}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 pl-12 text-[12px]">
                <span className="text-ink-fg/70">{c.highlights}</span>
                <span className="text-success font-semibold">{c.skills}</span>
              </div>
            </li>
          ))}
        </ul>

        <div className="mt-3.5 grid grid-cols-2 gap-2 border-t border-white/10 pt-3.5 text-[12px] text-white/80">
          {BUNDLE_ITEMS.map((item) => (
            <div
              key={item}
              className="flex items-center gap-1.5 rounded-lg bg-white/[0.04] px-2.5 py-1.5"
            >
              <Check size={13} className="text-success shrink-0" aria-hidden />
              <span className="truncate">{item}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function Faq({ cms = DEFAULT_CMS_CONFIG }: { cms?: CmsConfig }) {
  const copy = cms.content.recruiters;
  const items = copy.faqs.map((item) => ({
    q: formatCmsTemplate(item.q, cms),
    a: formatCmsTemplate(item.a, cms),
  }));
  return (
    <section
      aria-labelledby="faq-heading"
      className="mt-16 lg:grid lg:grid-cols-[1fr_1.2fr] lg:gap-10"
    >
      <div>
        <SectionTitle id="faq-heading" title={copy.faqTitle} rest={copy.faqRest} />
        <p className="text-subtle mt-3 hidden text-[15px] lg:block">
          {formatCmsTemplate(copy.faqSubtitle, cms)}
        </p>
      </div>
      <FaqList items={items} />
    </section>
  );
}

export function FinalCta({ total, cms = DEFAULT_CMS_CONFIG }: { total: number; cms?: CmsConfig }) {
  const copy = cms.content.recruiters;
  return (
    <section className="bg-ink text-ink-fg mt-16 rounded-3xl p-6 md:p-10">
      <p className="text-[28px] leading-[1.12] font-bold tracking-[-0.03em] md:text-[40px]">
        {copy.finalCtaHeadline} <span className="text-ink-fg/55">{copy.finalCtaMuted}</span>
      </p>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <Link
          href="/jobs"
          className="bg-accent rounded-xl px-5 py-3.5 text-center text-[16px] font-semibold text-white transition hover:brightness-95"
        >
          {total > 0 ? `Browse ${total.toLocaleString("en-IN")} jobs` : "Browse jobs"}
        </Link>
        <PassportSectionLink className="border-ink-fg/25 hover:bg-ink-fg/10 rounded-xl border px-5 py-3.5 text-center text-[16px] font-semibold transition-colors">
          {copy.finalCtaSecondaryButton}
        </PassportSectionLink>
      </div>
    </section>
  );
}
