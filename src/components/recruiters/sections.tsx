import Link from "@/components/ui/Link";
import {
  ArrowRight,
  BadgeCheck,
  Bookmark,
  Inbox,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
} from "lucide-react";
import SectionTitle from "./SectionTitle";
import SearchBar from "@/components/landing/SearchBar";
import CompanyLogo from "@/components/jobs/CompanyLogo";
import { buildJobCardView, type JobCardData } from "@/lib/jobs/card";
import { LEVEL_INFO } from "@/lib/constants";
import {
  APPLICATIONS_PER_PASSPORT,
  PASSPORT_VALID_MONTHS,
  REATTEMPT_DAYS,
} from "@/lib/qualify/rules";

const MONTHS = `${PASSPORT_VALID_MONTHS} months`;

// ── Hero ──────────────────────────────────────────────────

export function RecruiterHero({ totalJobs, cities }: { totalJobs: number; cities: string[] }) {
  return (
    <section className="mx-auto max-w-6xl px-4 pt-4 pb-6 md:px-6 md:pt-14">
      <Link
        href="/passport"
        className="border-line bg-surface text-fg hover:bg-canvas inline-flex max-w-full items-center gap-2 rounded-full border py-1 pr-1 pl-3.5 text-[14px] font-medium shadow-sm transition-colors"
      >
        <span className="truncate">New: add skills to your PW JOB Passport</span>
        <span className="bg-canvas grid h-6 w-6 shrink-0 place-items-center rounded-full">
          <ArrowRight size={13} aria-hidden />
        </span>
      </Link>

      <h1 className="text-fg mt-5 max-w-4xl text-[34px] leading-[1.08] font-bold tracking-[-0.035em] md:text-6xl">
        Jobs that hire on proof.{" "}
        <span className="text-muted">Qualify once, then skip the screening call.</span>
      </h1>

      <div className="mt-6 md:mt-10 md:max-w-4xl">
        <SearchBar initialCount={totalJobs} cities={cities} variant="card" />
      </div>
    </section>
  );
}

// ── Jobs preview ──────────────────────────────────────────

const PREVIEW_NAV = [
  { href: "/jobs", label: "All jobs", icon: Search },
  { href: "/saved", label: "Saved", icon: Bookmark },
  { href: "/applications", label: "Applications", icon: Inbox },
];

/**
 * A window onto the jobs page. Phones: the list. Laptops: side nav, list and the
 * first job opened on the right, like the jobs page itself.
 */
export function JobsPreview({ jobs, total }: { jobs: JobCardData[]; total: number }) {
  const first = jobs[0];
  if (!first) return null;
  const fadeLast = jobs.length > 3;
  const firstView = buildJobCardView(first);
  const firstPay = firstView.pay
    ? `${firstView.pay.primary}${firstView.pay.unit ?? ""}`
    : firstView.noPayLabel;

  return (
    <section
      aria-label="Newest jobs"
      className="border-line bg-surface overflow-hidden rounded-2xl border shadow-sm"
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
              const view = buildJobCardView(job, { showFullTime: false });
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

// ── Value props ───────────────────────────────────────────

const VALUE_PROPS = [
  {
    icon: Search,
    title: "Search without an account",
    text: "Browse, filter and read every job. Sign in only when you apply.",
  },
  {
    icon: BadgeCheck,
    title: "Qualify once, apply with proof",
    text: "One Qualification round earns a PW JOB Passport employers trust.",
  },
  {
    icon: RotateCcw,
    title: "A clear way back",
    text: `Not cleared? See exactly where, and reattempt free after ${REATTEMPT_DAYS} days.`,
  },
];

export function ValueProps() {
  return (
    <ul className="divide-line border-line mt-10 grid grid-cols-1 gap-6 md:mt-8 md:grid-cols-3 md:gap-0 md:divide-x md:border-y [&>*]:min-w-0">
      {VALUE_PROPS.map(({ icon: Icon, title, text }) => (
        <li key={title} className="flex gap-4 md:p-6">
          <span className="bg-accent-soft text-accent grid h-11 w-11 shrink-0 place-items-center rounded-xl md:h-10 md:w-10">
            <Icon size={20} aria-hidden />
          </span>
          <span>
            <span className="text-fg block text-[17px] font-semibold md:text-[15px]">{title}</span>
            <span className="text-subtle mt-1 block text-[15px] leading-relaxed md:text-[14px]">
              {text}
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}

// ── Levels table ──────────────────────────────────────────

const apps = APPLICATIONS_PER_PASSPORT;

const LEVEL_ROWS: { label: string; values: [string, string, string] }[] = [
  {
    label: "Roles",
    values: ["Entry roles and internships", "Roles up to ₹6 LPA", "Every role, any salary"],
  },
  { label: "Pay", values: ["₹2.5–3.5 LPA", "Up to ₹6 LPA", "Any salary"] },
  { label: "Internship stipend", values: ["~₹10k a month", "~₹20k a month", "Any stipend"] },
  { label: "Partner drives", values: ["Level 1 drives", "Level 1 and 2 drives", "Every drive"] },
  {
    label: "Where you qualify",
    values: [LEVEL_INFO[1].where, LEVEL_INFO[2].where, LEVEL_INFO[3].where],
  },
  {
    // Soft hyphen: the label column is narrow on phones.
    label: "Applica\u00ADtions",
    values: [
      `${apps.ONLINE} online, ${apps.CENTRE} at a centre`,
      `${apps.ONLINE} online, ${apps.CENTRE} at a centre`,
      `${apps.CENTRE}`,
    ],
  },
];

export function LevelsTable() {
  const levels = [1, 2, 3] as const;
  return (
    <section aria-labelledby="levels-heading" className="mt-16">
      <SectionTitle
        id="levels-heading"
        title="Three levels."
        rest="Your score decides what you can apply to."
      />
      <p className="text-subtle mt-3 text-[16px] leading-relaxed">
        One Qualification round. Score {LEVEL_INFO[1].minScore}% for Level 1,{" "}
        {LEVEL_INFO[2].minScore}% for Level 2, {LEVEL_INFO[3].minScore}% at a PW centre for Level 3.
        Every passport lasts {MONTHS}.
      </p>

      <div className="border-line bg-surface mt-6 rounded-2xl border">
        <table className="w-full table-fixed text-left">
          <caption className="sr-only">What each level lets you apply to</caption>
          <colgroup>
            <col className="w-[22%] md:w-[25%]" />
            <col />
            <col />
            <col />
          </colgroup>
          <thead>
            <tr className="border-line border-b">
              <td />
              {levels.map((l) => (
                <th
                  key={l}
                  scope="col"
                  className={`px-1.5 py-3 align-top md:px-4 ${l === 3 ? "bg-accent-soft rounded-tr-2xl" : ""}`}
                >
                  <span className="text-fg block text-[14px] font-bold md:text-[16px]">
                    Level {l}
                  </span>
                  <span className="text-subtle block text-[12px] font-semibold md:text-[14px]">
                    {LEVEL_INFO[l].name}
                  </span>
                  <span className="text-accent block text-[13px] font-bold">
                    {LEVEL_INFO[l].minScore}%+
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-line divide-y">
            {LEVEL_ROWS.map((row, r) => (
              <tr key={row.label}>
                <th
                  scope="row"
                  className="text-subtle px-2 py-3 align-top text-[12px] font-semibold md:px-4 md:text-[14px]"
                >
                  {row.label}
                </th>
                {row.values.map((v, i) => (
                  <td
                    key={i}
                    className={`text-fg px-1.5 py-3 align-top text-[13px] leading-snug md:px-4 md:text-[15px] ${
                      i === 2 ? "bg-accent-soft font-semibold" : ""
                    } ${i === 2 && r === LEVEL_ROWS.length - 1 ? "rounded-br-2xl" : ""}`}
                  >
                    {v}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

// ── Hiring card ───────────────────────────────────────────

const SHORTLIST = [
  {
    id: "HNT-FE-26-0917",
    track: "Frontend Engineer",
    logic: 88,
    ui: 84,
    a11y: 81,
    comms: 86,
    city: "Bengaluru",
  },
  {
    id: "HNT-FE-26-1003",
    track: "Frontend Engineer",
    logic: 85,
    ui: 90,
    a11y: 80,
    comms: 82,
    city: "Remote",
  },
  {
    id: "HNT-FE-26-1048",
    track: "Frontend Engineer",
    logic: 84,
    ui: 82,
    a11y: 83,
    comms: 85,
    city: "Bengaluru",
  },
  {
    id: "HNT-DA-26-0331",
    track: "Data Analyst",
    logic: 91,
    ui: 82,
    a11y: 80,
    comms: 84,
    city: "Noida",
  },
];

function Score({ n }: { n: number }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      {n}
      <span className="bg-accent hidden h-[3px] w-5 rounded-full md:inline-block" aria-hidden />
    </span>
  );
}

export function HiringCard() {
  return (
    <section
      id="recruiters"
      aria-labelledby="hiring-heading"
      className="bg-ink text-ink-fg mt-16 scroll-mt-24 rounded-3xl p-5 md:p-10 lg:grid lg:grid-cols-[1fr_1.3fr] lg:items-center lg:gap-10"
    >
      <div>
        <SectionTitle id="hiring-heading" title="Hiring?" rest="Start with proof." dark />
        <p className="text-ink-fg/75 mt-3 text-[16px] leading-relaxed">
          Every candidate arrives with a PW JOB Passport and scores against your pass mark, so you
          can skip the screening round.
        </p>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <a
            href="mailto:support@pwskills.com?subject=Post%20a%20job%20on%20Job%20Space"
            className="bg-accent rounded-xl px-5 py-3.5 text-center text-[16px] font-semibold text-white transition hover:brightness-95"
          >
            Post a job
          </a>
          <a
            href="#sample-shortlist"
            className="border-ink-fg/25 hover:bg-ink-fg/10 rounded-xl border px-5 py-3.5 text-center text-[16px] font-semibold transition-colors"
          >
            See a sample shortlist
          </a>
        </div>
      </div>

      <div id="sample-shortlist" className="mt-6 scroll-mt-24 rounded-2xl bg-white/5 p-1 lg:mt-0">
        <table className="w-full text-left">
          <caption className="text-ink-fg/55 px-3 pt-2 pb-1 text-left text-[12px] font-semibold tracking-[0.12em] uppercase">
            Sample shortlist
          </caption>
          <thead>
            <tr className="text-ink-fg/55 text-[13px]">
              <th scope="col" className="px-3 py-2 font-medium">
                Candidate
              </th>
              <th scope="col" className="px-3 py-2 text-right font-medium md:text-left">
                Logic
              </th>
              <th scope="col" className="px-3 py-2 text-right font-medium md:text-left">
                UI
              </th>
              <th scope="col" className="hidden px-3 py-2 font-medium md:table-cell">
                A11y
              </th>
              <th scope="col" className="hidden px-3 py-2 font-medium md:table-cell">
                Comms
              </th>
              <th scope="col" className="hidden px-3 py-2 font-medium xl:table-cell">
                City
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {SHORTLIST.map((c) => (
              <tr key={c.id}>
                <td className="px-3 py-3">
                  <span className="block font-mono text-[14px] tracking-wide">{c.id}</span>
                  <span className="text-ink-fg/55 hidden text-[12px] md:block">{c.track}</span>
                </td>
                <td className="px-3 py-3 text-right text-[15px] font-semibold md:text-left">
                  <Score n={c.logic} />
                </td>
                <td className="px-3 py-3 text-right text-[15px] font-semibold md:text-left">
                  <Score n={c.ui} />
                </td>
                <td className="hidden px-3 py-3 text-[15px] font-semibold md:table-cell">
                  <Score n={c.a11y} />
                </td>
                <td className="hidden px-3 py-3 text-[15px] font-semibold md:table-cell">
                  <Score n={c.comms} />
                </td>
                <td className="text-ink-fg/80 hidden px-3 py-3 text-[14px] xl:table-cell">
                  {c.city}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

// ── FAQ ───────────────────────────────────────────────────

const FAQ = [
  {
    q: "Do I need an account to search?",
    a: "No. Search, filter and read every job freely. You sign in only when you apply.",
  },
  {
    q: "What is the PW JOB Passport?",
    a: `One verified ID with your Qualification round scores, level and skills. Employers check it instead of a screening call. It lasts ${MONTHS}.`,
  },
  {
    q: "How do the levels work?",
    a: `Score ${LEVEL_INFO[1].minScore}% for Level 1, ${LEVEL_INFO[2].minScore}% for Level 2 and ${LEVEL_INFO[3].minScore}% for Level 3. Online rounds go up to Level 2. Level 3 needs a round at a PW centre. You can apply to jobs at your level or below.`,
  },
  {
    q: "Can I add skills later?",
    a: "Yes. Update the skills on your career profile any time. Your next round adds the ones you prove to your passport.",
  },
  {
    q: "What if I don't clear the round?",
    a: `You see your score in each area, so you know what to work on. Book again after ${REATTEMPT_DAYS} days.`,
  },
  {
    q: "Do I have to buy a course?",
    a: "No. HUNTER Prep is optional. You can book a round without it.",
  },
];

export function Faq() {
  return (
    <section
      aria-labelledby="faq-heading"
      className="mt-16 lg:grid lg:grid-cols-[1fr_1.2fr] lg:gap-10"
    >
      <div>
        <SectionTitle id="faq-heading" title="Questions," rest="answered." />
        <p className="text-subtle mt-3 hidden text-[15px] lg:block">
          Everything about the PW JOB Passport, levels and scoring.
        </p>
      </div>
      <div className="border-line mt-5 border-t lg:mt-0">
        {FAQ.map(({ q, a }, i) => (
          <details key={q} open={i === 0} className="group border-line border-b">
            <summary className="text-fg hover:text-accent flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-[17px] font-semibold transition-colors [&::-webkit-details-marker]:hidden">
              {q}
              <Plus
                size={20}
                className="text-subtle shrink-0 transition-transform group-open:rotate-45"
                aria-hidden
              />
            </summary>
            <p className="text-subtle pb-5 text-[15px] leading-relaxed">{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

// ── Final CTA ─────────────────────────────────────────────

export function FinalCta({ total }: { total: number }) {
  return (
    <section className="bg-ink text-ink-fg mt-16 rounded-3xl p-6 md:p-10">
      <p className="text-[28px] leading-[1.12] font-bold tracking-[-0.03em] md:text-[40px]">
        Your next job is one search away. <span className="text-ink-fg/55">Prove it once.</span>
      </p>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <Link
          href="/jobs"
          className="bg-accent rounded-xl px-5 py-3.5 text-center text-[16px] font-semibold text-white transition hover:brightness-95"
        >
          {total > 0 ? `Browse ${total.toLocaleString("en-IN")} jobs` : "Browse jobs"}
        </Link>
        <Link
          href="/passport/sample"
          className="border-ink-fg/25 hover:bg-ink-fg/10 rounded-xl border px-5 py-3.5 text-center text-[16px] font-semibold transition-colors"
        >
          About the passport
        </Link>
      </div>
    </section>
  );
}
