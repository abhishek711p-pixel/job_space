import Link from "@/components/ui/Link";
import {
  BookOpen,
  Briefcase,
  CalendarDays,
  Check,
  ChevronDown,
  Clock,
  Gift,
  IndianRupee,
  Laptop,
  ShieldCheck,
  Star,
  UserRound,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import JobActionBar from "@/components/jobs/JobActionBar";
import ShareJob from "@/components/jobs/ShareJob";
import CompanyLogo from "@/components/jobs/CompanyLogo";
import BackButton from "@/components/ui/BackButton";
import { buildJobDetailView, type BenefitIcon } from "@/lib/jobs/detail-view";
import type { JobDetailData } from "@/lib/services/job-detail";
import {
  experienceLabel,
  formatLpa,
  formatStipend,
  jobTypeLabel,
  postedLabel,
  workModeLabel,
} from "@/lib/format";

const BENEFIT_ICONS: Record<BenefitIcon, LucideIcon> = {
  shield: ShieldCheck,
  book: BookOpen,
  calendar: CalendarDays,
  briefcase: Briefcase,
  rupee: IndianRupee,
  laptop: Laptop,
  gift: Gift,
};

const HIGHLIGHT_ICONS = { star: Star, briefcase: Briefcase, rupee: IndianRupee, clock: Clock };

const EMPLOYMENT_TYPE = {
  FULL_TIME: "FULL_TIME",
  PART_TIME: "PART_TIME",
  INTERNSHIP: "INTERN",
  CONTRACT: "CONTRACTOR",
} as const;

function SectionTitle({ id, children }: { id?: string; children: React.ReactNode }) {
  return (
    <h2 id={id} className="text-fg text-[22px] font-bold tracking-tight">
      {children}
    </h2>
  );
}

function Accordion({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details className="group border-line border-b">
      <summary className="text-fg flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-[19px] font-semibold [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronDown
          size={18}
          aria-hidden
          className="text-subtle shrink-0 transition-transform group-open:rotate-180"
        />
      </summary>
      <div className="text-fg/80 pb-5 text-[15px] leading-relaxed">{children}</div>
    </details>
  );
}

function List({ items }: { items: string[] }) {
  return (
    <ul className="space-y-2">
      {items.map((item) => (
        <li key={item} className="flex gap-3">
          <span aria-hidden className="bg-subtle mt-2.5 h-px w-2 shrink-0" />
          {item}
        </li>
      ))}
    </ul>
  );
}

function JobPostingJsonLd({ detail }: { detail: JobDetailData }) {
  const { job } = detail;
  const data = {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: job.title,
    description: job.description ?? job.summary,
    datePosted: job.publishedAt?.toISOString(),
    ...(job.deadline ? { validThrough: job.deadline.toISOString() } : {}),
    employmentType: EMPLOYMENT_TYPE[job.type],
    hiringOrganization: {
      "@type": "Organization",
      name: job.company.name,
      ...(job.company.website ? { sameAs: job.company.website } : {}),
    },
    ...(job.workMode === "REMOTE"
      ? {
          jobLocationType: "TELECOMMUTE",
          applicantLocationRequirements: { "@type": "Country", name: "India" },
        }
      : {
          jobLocation: {
            "@type": "Place",
            address: { "@type": "PostalAddress", addressLocality: job.city, addressCountry: "IN" },
          },
        }),
    ...(job.salaryMin != null
      ? {
          baseSalary: {
            "@type": "MonetaryAmount",
            currency: "INR",
            value: {
              "@type": "QuantitativeValue",
              minValue: job.salaryMin,
              maxValue: job.salaryMax ?? job.salaryMin,
              unitText: "YEAR",
            },
          },
        }
      : {}),
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}

export default function JobDetail({ detail }: { detail: JobDetailData }) {
  const { job, postedDaysAgo, similar } = detail;
  const view = buildJobDetailView(job, postedDaysAgo);
  // Signed out visitors are sent to sign in by proxy.ts and come straight back here.
  const applyHref = `/jobs/${job.id}/apply`;

  return (
    <>
      <JobPostingJsonLd detail={detail} />
      <main className="mx-auto max-w-2xl px-4 pt-4 pb-14 md:max-w-3xl md:px-6 lg:max-w-6xl lg:pt-8">
        <BackButton />

        {/* Header */}
        <header className="mt-6 flex gap-4 lg:items-start">
          <CompanyLogo
            name={job.company.name}
            color={job.company.logoColor}
            logoUrl={job.company.logoUrl}
            size={56}
          />
          <div className="min-w-0">
            <h1 className="text-fg text-[28px] leading-tight font-bold tracking-tight">
              {job.title}
            </h1>
            <p className="mt-2 flex flex-wrap items-center gap-2 text-[16px]">
              <a
                href="#about-company"
                className="text-fg font-semibold underline underline-offset-4"
              >
                {job.company.name}
              </a>
              {job.company.rating != null && (
                <span className="text-fg flex items-center gap-1 font-semibold">
                  <Star size={14} aria-hidden className="fill-star text-star" />
                  {job.company.rating.toFixed(1)}
                </span>
              )}
            </p>
            <p className="text-subtle mt-2 text-[15px]">{view.place}</p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {view.chips.map((chip) => (
                <li
                  key={chip}
                  className="bg-line/60 text-fg rounded-lg px-3 py-1 text-sm font-medium"
                >
                  {chip}
                </li>
              ))}
            </ul>
            <p className="text-subtle mt-3 text-sm">{view.headerMeta.join(" · ")}</p>
          </div>
          {/* Laptops: actions sit in the header. Phones get the fixed bar at the bottom. */}
          <div className="ml-auto hidden shrink-0 lg:block">
            <JobActionBar
              jobId={job.id}
              title={job.title}
              companyName={job.company.name}
              applyHref={applyHref}
              inline
            />
          </div>
        </header>

        {/* Facts */}
        <dl className="border-line bg-surface divide-line mt-8 grid grid-cols-2 overflow-hidden rounded-2xl border lg:flex lg:divide-x">
          {view.facts.map((fact, i) => (
            <div
              key={fact.label}
              className={`border-line p-4 lg:min-w-0 lg:flex-1 lg:border-0 lg:p-5 ${i % 2 === 0 ? "border-r" : ""} ${
                i < view.facts.length - 2 ? "border-b" : ""
              }`}
            >
              <dt className="text-subtle text-sm">{fact.label}</dt>
              <dd className="text-fg mt-2 text-[17px] font-bold">{fact.value}</dd>
              {fact.note && <dd className="text-subtle mt-1 text-sm">{fact.note}</dd>}
            </div>
          ))}
        </dl>

        <div className="lg:mt-8 lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-10">
          <div className="min-w-0">
            {/* Highlights */}
            <ul className="bg-accent-soft mt-6 space-y-3 rounded-2xl p-5 lg:mt-0 lg:grid lg:grid-cols-2 lg:space-y-0 lg:gap-x-6 lg:gap-y-3">
              {view.highlights.map(({ icon, text }) => {
                const Icon = HIGHLIGHT_ICONS[icon];
                return (
                  <li key={text} className="text-fg flex items-center gap-3 text-[16px]">
                    <Icon size={18} aria-hidden className="text-accent shrink-0" />
                    {text}
                  </li>
                );
              })}
            </ul>

            {/* About the role */}
            <section aria-labelledby="about-role" className="mt-10">
              <SectionTitle id="about-role">About the role</SectionTitle>
              <p className="text-fg/80 mt-3 text-[16px] leading-relaxed whitespace-pre-line">
                {view.about}
              </p>
              <dl className="border-line bg-surface divide-line mt-5 divide-y rounded-2xl border">
                <div className="p-4">
                  <dt className="text-subtle text-sm">Team</dt>
                  <dd className="text-fg mt-1 text-[15px]">{view.team}</dd>
                </div>
                <div className="p-4">
                  <dt className="text-subtle text-sm">Reports to</dt>
                  <dd className="text-fg mt-1 text-[15px] font-semibold">{view.reportsTo}</dd>
                </div>
              </dl>
            </section>

            {view.responsibilities.length > 0 && (
              <section aria-labelledby="what-youll-do" className="mt-10">
                <SectionTitle id="what-youll-do">What you&apos;ll do</SectionTitle>
                <ul className="mt-4 space-y-3">
                  {view.responsibilities.map((item) => (
                    <li key={item} className="text-fg flex gap-3 text-[16px]">
                      <span
                        aria-hidden
                        className="bg-accent mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full"
                      />
                      {item}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Requirements */}
            {(view.mustHaves.length > 0 || view.goodToHaves.length > 0) && (
              <section aria-labelledby="looking-for" className="mt-10">
                <SectionTitle id="looking-for">What we&apos;re looking for</SectionTitle>
                <div className="border-line bg-surface mt-4 space-y-5 rounded-2xl border p-5">
                  {view.mustHaves.length > 0 && (
                    <div>
                      <p className="text-success flex items-center gap-2 text-sm font-semibold tracking-wide uppercase">
                        <Check size={16} aria-hidden />
                        Must have
                      </p>
                      <div className="text-fg mt-3 text-[15px]">
                        <List items={view.mustHaves} />
                      </div>
                    </div>
                  )}
                  {view.goodToHaves.length > 0 && (
                    <div>
                      <p className="text-subtle text-sm font-semibold tracking-wide uppercase">
                        Good to have
                      </p>
                      <div className="text-fg mt-3 text-[15px]">
                        <List items={view.goodToHaves} />
                      </div>
                    </div>
                  )}
                </div>
                <p className="text-subtle mt-3 text-sm">
                  Missing a good-to-have? Apply anyway. Must-haves are what we screen on.
                </p>
              </section>
            )}

            {(view.tools.length > 0 || view.education) && (
              <div className="border-line mt-8 border-t">
                {view.tools.length > 0 && (
                  <Accordion title="Tools you'll use">
                    <List items={view.tools} />
                  </Accordion>
                )}
                {view.education && (
                  <Accordion title="Education">
                    <p className="whitespace-pre-line">{view.education}</p>
                  </Accordion>
                )}
              </div>
            )}

            {/* Pay and benefits */}
            {(view.pay.total || view.benefits.length > 0) && (
              <section aria-labelledby="pay" className="mt-10">
                <SectionTitle id="pay">Pay and benefits</SectionTitle>
                {view.pay.total && (
                  <div className="border-line bg-surface mt-4 rounded-2xl border">
                    <div className="p-5">
                      <p className="text-subtle text-sm">Total CTC</p>
                      <p className="text-fg mt-1 text-3xl font-bold tracking-tight">
                        {view.pay.total}
                      </p>
                      {view.pay.totalNote && (
                        <p className="text-subtle mt-1 text-sm">{view.pay.totalNote}</p>
                      )}
                    </div>
                    {(view.pay.fixed || view.pay.variable) && (
                      <dl className="border-line grid grid-cols-2 border-t p-5">
                        <div>
                          <dt className="text-subtle text-sm">Fixed</dt>
                          <dd className="text-fg mt-1 text-[16px] font-bold">
                            {view.pay.fixed ?? "Not disclosed"}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-subtle text-sm">Variable</dt>
                          <dd className="text-fg mt-1 text-[16px] font-bold">
                            {view.pay.variable ?? "None"}
                          </dd>
                        </div>
                      </dl>
                    )}
                  </div>
                )}
                {view.benefits.length > 0 && (
                  <ul className="mt-3 space-y-3">
                    {view.benefits.map((benefit) => {
                      const Icon = BENEFIT_ICONS[benefit.icon];
                      return (
                        <li
                          key={benefit.title}
                          className="border-line bg-surface flex items-center gap-4 rounded-2xl border p-4"
                        >
                          <Icon size={20} aria-hidden className="text-fg shrink-0" />
                          <div>
                            <p className="text-fg text-[16px] font-semibold">{benefit.title}</p>
                            {benefit.detail && (
                              <p className="text-subtle mt-0.5 text-[15px]">{benefit.detail}</p>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            )}

            {(view.workDetails ||
              view.qualificationChecks.length > 0 ||
              view.hiringProcess.length > 0 ||
              view.roleDetails) && (
              <div className="border-line mt-10 border-t">
                {view.workDetails && (
                  <Accordion title="Work details">
                    <p className="whitespace-pre-line">{view.workDetails}</p>
                  </Accordion>
                )}
                {view.qualificationChecks.length > 0 && (
                  <Accordion title="What the Qualification round checks">
                    <List items={view.qualificationChecks} />
                  </Accordion>
                )}
                {view.hiringProcess.length > 0 && (
                  <Accordion title="Hiring process">
                    <ol className="space-y-2">
                      {view.hiringProcess.map((step, i) => (
                        <li key={step} className="flex gap-3">
                          <span className="text-accent font-semibold">{i + 1}.</span>
                          {step}
                        </li>
                      ))}
                    </ol>
                  </Accordion>
                )}
                {view.roleDetails && (
                  <Accordion title="Role details">
                    <p className="whitespace-pre-line">{view.roleDetails}</p>
                  </Accordion>
                )}
              </div>
            )}

            {/* Company */}
            <section
              id="about-company"
              aria-labelledby="about-company-title"
              className="border-line bg-surface mt-10 scroll-mt-20 rounded-2xl border p-5"
            >
              <div className="flex gap-4">
                <CompanyLogo
                  name={job.company.name}
                  color={job.company.logoColor}
                  logoUrl={job.company.logoUrl}
                  size={40}
                />
                <div>
                  <h2
                    id="about-company-title"
                    className="text-fg text-[20px] font-bold tracking-tight"
                  >
                    About {job.company.name}
                  </h2>
                  {job.company.description && (
                    <p className="text-subtle mt-1 text-[15px] leading-relaxed">
                      {job.company.description}
                    </p>
                  )}
                </div>
              </div>
              {view.companyFacts.length > 0 && (
                <dl className="border-line mt-5 grid grid-cols-2 gap-x-4 gap-y-5 border-t pt-5">
                  {view.companyFacts.map((fact) => (
                    <div key={fact.label}>
                      <dt className="text-subtle text-sm">{fact.label}</dt>
                      <dd className="text-fg mt-1 text-[16px] font-semibold break-words">
                        {fact.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </section>

            <p className="text-subtle mt-8 text-sm leading-relaxed">
              {view.equalOpportunity}{" "}
              <a
                href={`mailto:support@pwskills.com?subject=${encodeURIComponent(`Report job ${job.id}`)}`}
                className="text-fg font-medium underline underline-offset-4"
              >
                Report this job
              </a>
            </p>
          </div>

          <aside className="lg:sticky lg:top-24">
            {/* Path */}
            <section
              aria-labelledby="path"
              className="border-line bg-surface mt-10 rounded-2xl border p-5 lg:mt-0"
            >
              <h2 id="path" className="text-fg text-[22px] font-bold tracking-tight">
                Your path to this job
              </h2>
              <p className="text-subtle mt-1 text-[15px]">0 of {view.path.length} done</p>
              <ol className="mt-5">
                {view.path.map((step, i) => (
                  <li key={step.title} className="relative flex gap-4 pb-6 last:pb-0">
                    {i < view.path.length - 1 && (
                      <span
                        aria-hidden
                        className="bg-line absolute top-10 bottom-1 left-[19px] w-px"
                      />
                    )}
                    <span
                      className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-semibold ${
                        i === 0
                          ? "bg-accent text-white"
                          : "bg-canvas text-subtle border-line border"
                      }`}
                    >
                      {i + 1}
                    </span>
                    <div className="pt-1.5">
                      <p className="text-fg text-[16px] font-semibold">{step.title}</p>
                      <p className="text-subtle mt-0.5 text-[15px]">{step.detail}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <Link
                href={applyHref}
                className="bg-accent shadow-accent mt-6 flex h-12 items-center justify-center rounded-xl text-[16px] font-semibold text-white transition hover:brightness-95"
              >
                Start
              </Link>
              <p className="text-subtle mt-4 text-sm leading-relaxed">{view.pathNote}</p>
            </section>

            {/* Posted by */}
            <section className="border-line bg-surface mt-4 rounded-2xl border p-5">
              <p className="text-subtle text-sm">Posted by</p>
              <div className="mt-3 flex items-center gap-3">
                <span className="bg-accent-soft text-accent grid h-12 w-12 shrink-0 place-items-center rounded-full">
                  <UserRound size={22} aria-hidden />
                </span>
                <div>
                  <p className="text-fg text-[16px] font-semibold">{view.postedBy.name}</p>
                  <p className="text-subtle text-[15px]">{view.postedBy.role}</p>
                </div>
              </div>
              {view.postedBy.reply && (
                <p className="text-subtle mt-3 flex items-center gap-2 text-sm">
                  <Clock size={14} aria-hidden />
                  {view.postedBy.reply}
                </p>
              )}
            </section>

            {/* Share */}
            <section
              aria-labelledby="share"
              className="border-line bg-surface mt-4 rounded-2xl border p-5"
            >
              <h2 id="share" className="text-fg text-[18px] font-semibold">
                Share this job
              </h2>
              <div className="mt-4">
                <ShareJob title={job.title} companyName={job.company.name} />
              </div>
              <p className="text-subtle mt-4 text-sm">
                Know someone who fits? Referrals are reviewed first.
              </p>
            </section>
          </aside>
        </div>

        {/* Similar jobs */}
        {similar.length > 0 && (
          <section aria-labelledby="similar" className="mt-10 lg:mt-16">
            <div className="flex items-center justify-between">
              <SectionTitle id="similar">Similar jobs</SectionTitle>
              <Link
                href={`/jobs?category=${job.category.slug}`}
                className="text-fg flex items-center gap-1 text-[15px] font-semibold"
              >
                See all <span aria-hidden>→</span>
              </Link>
            </div>
            <ul className="border-line bg-surface divide-line mt-4 divide-y rounded-2xl border">
              {similar.map((s) => {
                const pay =
                  s.type === "INTERNSHIP" && formatStipend(s.stipendMin, s.stipendMax)
                    ? `${formatStipend(s.stipendMin, s.stipendMax)} /mo`
                    : formatLpa(s.salaryMin, s.salaryMax);
                return (
                  <li key={s.id}>
                    <Link
                      href={`/jobs/${s.id}`}
                      className="hover:bg-canvas flex gap-4 p-5 transition-colors"
                    >
                      <CompanyLogo
                        name={s.companyName}
                        color={s.logoColor}
                        logoUrl={s.logoUrl}
                        size={40}
                      />
                      <div className="min-w-0">
                        <p className="text-fg text-[16px] font-semibold">{s.title}</p>
                        <p className="text-subtle mt-1 text-[15px]">
                          {[
                            s.companyName,
                            s.workMode === "REMOTE" ? "Remote" : s.city,
                            workModeLabel(s.workMode),
                            jobTypeLabel(s.type),
                            experienceLabel(s.fresher, s.expMin, s.expMax),
                          ].join(" · ")}
                        </p>
                        <p className="mt-3 flex items-baseline gap-3">
                          {pay && <span className="text-fg text-[16px] font-bold">{pay}</span>}
                          <span className="text-subtle text-sm">
                            {postedLabel(s.postedDaysAgo)}
                          </span>
                        </p>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </main>

      <JobActionBar
        jobId={job.id}
        title={job.title}
        companyName={job.company.name}
        applyHref={applyHref}
      />
    </>
  );
}
