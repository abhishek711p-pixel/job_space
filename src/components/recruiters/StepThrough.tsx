"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import Link from "@/components/ui/Link";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  Camera,
  Check,
  FileText,
  Laptop,
  Mail,
  Maximize2,
  Mic,
  Search,
  ShieldCheck,
  Ticket,
  type LucideIcon,
} from "lucide-react";
import SectionTitle from "./SectionTitle";
import ScrollToHash from "@/components/ui/ScrollToHash";
import { buildSamplePassport, EXAMPLE_AREAS, EXAMPLE_JOB_AREAS } from "@/lib/passport/sample";
import { passMarkLabel } from "@/lib/constants";
import { roundFormatFor } from "@/lib/qualify/rules";
import { DEFAULT_CMS_CONFIG } from "@/lib/cms/defaults";
import { sortedLevels } from "@/lib/cms/helpers";
import type { CmsConfig } from "@/lib/cms/types";

type Fact = {
  label: string;
  value: string;
};

type Step = {
  title: string;
  time: string;
  icon: LucideIcon;
  you: string;
  us: string;
  facts: [Fact, Fact, Fact];
  points: [string, string];
  action?: { href: string; label: string };
  preview: ReactNode;
};

function Chip({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-lg bg-white/10 px-2.5 py-1 text-[13px] font-medium text-white/85">
      {children}
    </span>
  );
}

const SKILLS = [
  { name: "React", has: true },
  { name: "TypeScript", has: true },
  { name: "Next.js", has: true },
  { name: "SQL (DBMS)", has: false },
];

const PIPELINE_STAGES = ["Applied", "In review", "Shortlisted", "Interview", "Selected"] as const;

function buildSteps(cms: CmsConfig): Step[] {
  const levels = sortedLevels(cms.levels);
  const top = levels[levels.length - 1] ?? DEFAULT_CMS_CONFIG.levels[2];
  const baseOnline = levels.find((l) => l.online) ?? levels[0];
  const onlineLevels = levels.filter((l) => l.online);
  const maxOnline = onlineLevels[onlineLevels.length - 1]?.level ?? baseOnline.level;
  const format = roundFormatFor(cms.rules, levels);
  const earlyMin = cms.rules.linkOpensEarlyMinutes;
  const sample = buildSamplePassport(cms.rules);
  const levelSpan =
    levels.length <= 3
      ? `Level ${levels.map((l) => l.level).join(", ")}`
      : `Level ${levels[0].level} to ${top.level}`;

  const steps: Step[] = [
    {
      title: "Search",
      time: "Any time",
      icon: Search,
      you: "Filter by role, city, work mode, or pay with no sign-in needed.",
      us: "Show pay upfront, set the job level, and match your skills.",
      facts: [
        { label: "Browse", value: "No sign-in" },
        { label: "Job levels", value: levelSpan },
        { label: "Skill match", value: "Shown per job" },
      ],
      points: [
        `Jobs without disclosed pay default to Level ${levels[0]?.level ?? 1}.`,
        "Pass mark and round mode appear before you apply.",
      ],
      action: { href: "/jobs", label: "Browse open jobs" },
      preview: (
        <div className="space-y-3.5">
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-[12px] text-white/75">
            <Search size={14} className="text-accent shrink-0" aria-hidden />
            <span className="font-medium text-white">Frontend</span>
            <span className="text-white/30">·</span>
            <span>Bengaluru</span>
            <span className="text-white/30">·</span>
            <span>Hybrid</span>
            <span className="ml-auto rounded-md bg-white/10 px-2 py-0.5 text-[11px] font-semibold text-white/80">
              1 to 3 yrs
            </span>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[18px] font-bold text-white">Frontend Engineer</p>
                <p className="text-[13px] text-white/60">Northstar Labs · Bengaluru · Hybrid</p>
              </div>
              <p className="text-accent shrink-0 text-[16px] font-bold">₹8-10 LPA</p>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              <Chip>Full-time</Chip>
              <Chip>Level {top.level}</Chip>
              <Chip>{top.where}</Chip>
            </div>

            <div className="mt-3.5 flex items-center gap-2 rounded-lg bg-white/[0.06] px-3 py-2 text-[13px] text-white/80">
              <ShieldCheck size={15} className="text-accent shrink-0" aria-hidden />
              <span>
                Needs Level {top.level} passport ({passMarkLabel(top.level, levels)} in{" "}
                {top.roundMinutes} min)
              </span>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 text-[12px]">
              <span className="font-semibold tracking-[0.12em] text-white/55 uppercase">
                Skill match against profile
              </span>
              <span className="font-semibold text-white">3 of 4 skills (75%)</span>
            </div>
            <div className="mt-2 h-1.5 rounded-full bg-white/10" aria-hidden>
              <div className="bg-success h-full w-3/4 rounded-full" />
            </div>
            <ul className="mt-2.5 flex flex-wrap gap-2">
              {SKILLS.map((s) => (
                <li
                  key={s.name}
                  className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[13px] font-medium ${
                    s.has ? "bg-success/20 text-white" : "border border-white/20 text-white/60"
                  }`}
                >
                  {s.has && <Check size={13} aria-hidden />}
                  {s.name}
                  {!s.has && <span className="sr-only">(to add or prove)</span>}
                </li>
              ))}
            </ul>
          </div>
        </div>
      ),
    },
    {
      title: "Add your resume once",
      time: "About 2 min",
      icon: FileText,
      you: "Upload a PDF, Word (.docx), or LinkedIn PDF resume.",
      us: "Extract your roles, education, and skills into your profile.",
      facts: [
        { label: "Formats", value: "PDF or DOCX" },
        { label: "Limit", value: "2 MB · 6 pages" },
        { label: "Privacy", value: "Private file" },
      ],
      points: [
        "Edit any parsed field before saving, or fill it manually.",
        "Replacing a resume never alters past applications.",
      ],
      action: { href: "/profile", label: "Build your profile" },
      preview: (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.04] p-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/10 text-white">
                <FileText size={18} aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="truncate text-[15px] font-bold text-white">aarav-shah-resume.pdf</p>
                <p className="text-[12px] text-white/60">PDF · 420 KB · Read in seconds</p>
              </div>
            </div>
            <span className="bg-success/20 shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-white">
              Parsed
            </span>
          </div>

          <dl className="divide-y divide-white/10 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 text-[13px]">
            {[
              ["Name", "Aarav Shah"],
              ["Experience", "2 yrs · Frontend Engineer"],
              ["Education", "B.Tech, 2024"],
              ["Preferences", "Hybrid / Remote · Immediate"],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3 py-2">
                <dt className="text-white/55">{k}</dt>
                <dd className="text-right font-semibold text-white">{v}</dd>
              </div>
            ))}
          </dl>

          <div>
            <p className="text-[12px] font-semibold tracking-[0.12em] text-white/55 uppercase">
              Extracted skills
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {["JavaScript", "React", "Next.js", "TypeScript", "SQL"].map((s) => (
                <Chip key={s}>{s}</Chip>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-[12px]">
            {["Experience", "Education", "Skills"].map((sec) => (
              <div
                key={sec}
                className="flex items-center gap-1.5 rounded-lg bg-white/[0.05] px-2.5 py-1.5 text-white/80"
              >
                <Check size={13} className="text-success shrink-0" aria-hidden />
                <span className="truncate">{sec}</span>
              </div>
            ))}
          </div>
        </div>
      ),
    },
    {
      title: "Book your round",
      time: "About 1 min",
      icon: Ticket,
      you: "Pick online or a PW centre, then choose an open slot.",
      us: "Hold your seat, issue a pass code, and email the test link.",
      facts: [
        {
          label: `Online (L1-L${maxOnline})`,
          value: `${format.ONLINE.minutes} min · ${format.ONLINE.questions} Qs`,
        },
        {
          label: `Centre (L1-L${top.level})`,
          value: `${format.CENTRE.minutes} min · ${format.CENTRE.questions} Qs`,
        },
        {
          label: "Window",
          value: `${cms.rules.bookingWindowDays} days · ${Math.round(cms.rules.bookingLeadMinutes / 60)}h lead`,
        },
      ],
      points: [
        `Centre-only rounds run at PW centres (Mon to Sat).`,
        `Your test link opens ${earlyMin} min before your slot.`,
      ],
      action: { href: "/qualify/book", label: "See round booking" },
      preview: (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <div className="border-accent bg-accent/15 rounded-xl border p-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-bold text-white">{format.ONLINE.title}</span>
                <Laptop size={15} className="text-accent shrink-0" aria-hidden />
              </div>
              <p className="mt-0.5 text-[12px] text-white/75">
                L1 to L{maxOnline} · {format.ONLINE.minutes} min · {format.ONLINE.questions} Qs
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.04] p-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-semibold text-white/85">
                  {format.CENTRE.title}
                </span>
                <Building2 size={15} className="shrink-0 text-white/55" aria-hidden />
              </div>
              <p className="mt-0.5 text-[12px] text-white/60">
                L1 to L{top.level} · {format.CENTRE.minutes} min · {format.CENTRE.questions} Qs
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.04] p-3">
            <div className="flex items-center gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/10 text-white">
                <Ticket size={18} aria-hidden />
              </span>
              <div>
                <p className="text-[15px] font-bold text-white">Qualification round pass</p>
                <p className="text-[12px] text-white/60">Target: Level 2 · {format.ONLINE.title}</p>
              </div>
            </div>
            <span className="bg-success/20 shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-white">
              Confirmed
            </span>
          </div>

          <dl className="grid grid-cols-2 gap-2 text-[13px]">
            {[
              ["Slot (IST)", "Sat · 11:00 AM"],
              ["Format", `${format.ONLINE.minutes} min · ${format.ONLINE.questions} questions`],
              ["Pass code", "QR-7K2M-9XPA"],
              ["Link opens", `10:50 AM (${earlyMin} min early)`],
            ].map(([k, v]) => (
              <div key={k} className="rounded-xl bg-white/[0.05] p-2.5">
                <dt className="text-[11px] font-medium text-white/55 uppercase">{k}</dt>
                <dd className="mt-0.5 font-semibold text-white">{v}</dd>
              </div>
            ))}
          </dl>

          <div className="grid grid-cols-3 gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-[12px] text-white/75">
            <div className="flex items-center gap-1.5">
              <Check size={13} className="text-success shrink-0" aria-hidden />
              <span>Seat held</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Mail size={13} className="text-accent shrink-0" aria-hidden />
              <span>Link emailed</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Laptop size={13} className="shrink-0 text-white/60" aria-hidden />
              <span>Opens -{earlyMin}m</span>
            </div>
          </div>
        </div>
      ),
    },
    {
      title: "Take the round",
      time: `${format.ONLINE.minutes} to ${format.CENTRE.minutes} min`,
      icon: Laptop,
      you: "Join on a laptop with camera, mic, and full screen on.",
      us: "Proctor the round and score each area.",
      facts: [
        { label: `Level ${baseOnline.level}`, value: `Pass at ${baseOnline.minScore}%+` },
        { label: `Level ${top.level}`, value: `Pass ${passMarkLabel(top.level, levels)}` },
        { label: "Reattempt", value: `After ${cms.rules.reattemptDays} days` },
      ],
      points: [
        `${cms.rules.areaLabels.length} core areas are scored plus any job-specific areas.`,
        "Missed attempts still show full area-wise scores.",
      ],
      action: { href: "/recruiters#passport", label: "Check passport levels" },
      preview: (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[16px] font-bold text-white">
                PW centre round · {format.CENTRE.minutes} min
              </p>
              <p className="text-[12px] text-white/60">
                {format.CENTRE.questions} questions · Proctored round
              </p>
            </div>
            <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-white/80">
              Level {top.level} target
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-[11px] text-white/80 sm:grid-cols-4">
            {[
              { icon: Camera, label: "Camera" },
              { icon: Mic, label: "Mic" },
              { icon: Maximize2, label: "Full screen" },
              { icon: Laptop, label: "Laptop" },
            ].map(({ icon: Icon, label }) => (
              <div
                key={label}
                className="flex items-center justify-center gap-1 rounded-lg bg-white/[0.06] px-2 py-1.5"
              >
                <Icon size={12} className="text-success shrink-0" aria-hidden />
                <span className="truncate">{label}</span>
              </div>
            ))}
          </div>

          <ul className="space-y-2">
            {EXAMPLE_AREAS.map((a) => (
              <li key={a.label}>
                <div className="flex justify-between text-[13px]">
                  <span className="text-white/75">{a.label}</span>
                  <span className="font-semibold text-white tabular-nums">{a.score}%</span>
                </div>
                <div className="mt-1 h-1.5 rounded-full bg-white/10" aria-hidden>
                  <div className="bg-accent h-full rounded-full" style={{ width: `${a.score}%` }} />
                </div>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap gap-2 text-[12px]">
            {EXAMPLE_JOB_AREAS.map((a) => (
              <span key={a.label} className="rounded-lg bg-white/[0.06] px-2.5 py-1 text-white/80">
                {a.label}: <strong className="text-white">{a.score}%</strong>
              </span>
            ))}
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.05] px-3.5 py-2 text-[13px]">
            <span className="text-white/70">Pass mark: {passMarkLabel(top.level, levels)}</span>
            <span className="font-bold text-white">Overall 84% · Level {top.level} cleared</span>
          </div>
        </div>
      ),
    },
    {
      title: "Apply and get your result",
      time: "After your round",
      icon: BadgeCheck,
      you: "Apply to jobs at your passport level or below.",
      us: "Attach your passport, scores, skills, and resume snapshot.",
      facts: [
        { label: "Applications", value: `${cms.rules.applicationsPerPassport} per passport` },
        { label: "Validity", value: `${cms.rules.passportValidMonths} months` },
        { label: "Coverage", value: "Your level & below" },
      ],
      points: [
        "Higher levels upgrade your passport and reset validity.",
        "Track live status from Applied through Selected.",
      ],
      preview: (
        <div className="space-y-3.5">
          <div className="rounded-xl border border-white/15 bg-white/[0.05] p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold tracking-[0.12em] text-white/55 uppercase">
                  PW Job Passport
                </p>
                <p className="mt-0.5 font-mono text-[17px] font-bold text-white">
                  {sample.hunterId}
                </p>
              </div>
              <span className="bg-accent rounded-full px-2.5 py-1 text-[12px] font-bold text-white">
                Level {sample.level} · {sample.score}%
              </span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2 text-[12px] text-white/75">
              <span className="rounded-md bg-white/10 px-2 py-0.5">
                {cms.rules.applicationsPerPassport} of {cms.rules.applicationsPerPassport}{" "}
                applications left
              </span>
              <span className="rounded-md bg-white/10 px-2 py-0.5">
                Valid {cms.rules.passportValidMonths} months
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[14px] font-semibold text-white">
                Frontend Engineer · Level 2 job
              </p>
              <span className="bg-success/20 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[12px] font-semibold text-white">
                <Check size={12} aria-hidden />
                Eligible
              </span>
            </div>
            <div className="mt-2.5 grid grid-cols-3 gap-2 text-center text-[12px]">
              {levels.slice(0, 3).map((lvl) => (
                <div
                  key={lvl.level}
                  className="flex items-center justify-center gap-1 rounded-lg bg-white/[0.06] py-1.5 text-white/85"
                >
                  <Check size={12} className="text-success shrink-0" aria-hidden />
                  <span>Level {lvl.level}</span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <p className="text-[12px] font-semibold tracking-[0.12em] text-white/55 uppercase">
              Live application status
            </p>
            <ol className="mt-2 flex flex-wrap gap-1.5 text-center text-[11px] sm:grid sm:grid-cols-5">
              {PIPELINE_STAGES.map((stage, idx) => {
                const reached = idx <= 2;
                return (
                  <li
                    key={stage}
                    className={`rounded-lg px-2.5 py-2 font-medium sm:px-1 ${
                      idx === 2
                        ? "bg-accent font-semibold text-white"
                        : reached
                          ? "bg-white/15 text-white"
                          : "bg-white/[0.04] text-white/45"
                    }`}
                  >
                    {stage}
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      ),
    },
  ];
  return steps;
}

export default function StepThrough({ cms = DEFAULT_CMS_CONFIG }: { cms?: CmsConfig }) {
  const STEPS = buildSteps(cms);
  const [index, setIndex] = useState(0);
  const tablistRef = useRef<HTMLDivElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const step = STEPS[index] ?? STEPS[0]!;
  const next = STEPS[index + 1];
  const total = STEPS.length;
  const StepIcon = step.icon;

  useEffect(() => {
    const list = tablistRef.current;
    const tab = tabs.current[index];
    if (!list || !tab) return;
    // Scroll only the horizontal tablist so the outer page never jumps.
    const left = tab.offsetLeft - list.clientWidth / 2 + tab.clientWidth / 2;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    list.scrollTo({ left: Math.max(0, left), behavior: reduced ? "auto" : "smooth" });
  }, [index]);

  function go(i: number, focus = false) {
    const target = Math.max(0, Math.min(total - 1, i));
    setIndex(target);
    if (focus) tabs.current[target]?.focus();
  }

  function onKeyDown(e: KeyboardEvent<HTMLElement>) {
    const el = e.target as HTMLElement;
    if (el.closest("input, textarea, [contenteditable=true]")) return;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      go(index + 1, true);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      go(index - 1, true);
    } else if (e.key === "Home") {
      e.preventDefault();
      go(0, true);
    } else if (e.key === "End") {
      e.preventDefault();
      go(total - 1, true);
    }
  }

  return (
    <section
      id="how"
      aria-labelledby="how-step-heading"
      onKeyDown={onKeyDown}
      className="mt-16 scroll-mt-20"
    >
      <ScrollToHash id="how" />
      <SectionTitle
        id="how-step-heading"
        title="How it works."
        rest="Five steps from search to result."
      />
      <p className="text-subtle mt-3 text-[16px] leading-relaxed">
        Step through it. Each step shows how long it takes and who does the work.
      </p>

      <div
        ref={tablistRef}
        role="tablist"
        aria-label="Steps"
        className="-mx-4 mt-6 flex [scrollbar-width:none] gap-3 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {STEPS.map((s, i) => {
          const active = i === index;
          return (
            <button
              key={s.title}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`step-tab-${i}`}
              aria-selected={active}
              tabIndex={active ? 0 : -1}
              onClick={() => go(i)}
              className={`flex shrink-0 items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left whitespace-nowrap transition-colors lg:flex-auto ${
                active ? "border-fg bg-surface" : "border-line hover:bg-surface"
              }`}
            >
              <span
                className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-[13px] font-bold ${
                  active
                    ? "bg-accent text-white"
                    : i < index
                      ? "bg-fg text-canvas"
                      : "bg-line text-fg"
                }`}
              >
                {i < index ? <Check size={13} aria-hidden /> : i + 1}
              </span>
              <span className="min-w-0">
                <span className="text-fg block text-[14px] leading-snug font-semibold">
                  {s.title}
                </span>
                <span className="text-subtle block text-[12px]">{s.time}</span>
              </span>
            </button>
          );
        })}
      </div>

      <div
        id="step-panel"
        role="tabpanel"
        aria-labelledby={`step-tab-${index}`}
        className="mt-4 grid gap-4 md:grid-cols-2"
      >
        <div className="border-line bg-surface flex flex-col rounded-2xl border p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-subtle text-[14px] font-medium">
                Step {index + 1} of {total} · {step.time}
              </p>
              <h3 className="text-fg mt-1 text-[24px] font-bold tracking-tight">{step.title}</h3>
            </div>
            <span className="bg-accent-soft text-accent grid h-9 w-9 shrink-0 place-items-center rounded-xl">
              <StepIcon size={18} aria-hidden />
            </span>
          </div>

          <dl className="border-line divide-line mt-3.5 divide-y rounded-xl border">
            <div className="grid grid-cols-[84px_1fr] gap-3 p-3">
              <dt className="text-subtle text-[13px] font-semibold">You</dt>
              <dd className="text-fg text-[14px] leading-snug">{step.you}</dd>
            </div>
            <div className="grid grid-cols-[84px_1fr] gap-3 p-3">
              <dt className="text-subtle text-[13px] font-semibold">Job Space</dt>
              <dd className="text-fg text-[14px] leading-snug">{step.us}</dd>
            </div>
          </dl>

          <dl className="mt-3.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
            {step.facts.map((fact) => (
              <div key={fact.label} className="border-line bg-canvas rounded-xl border px-3 py-2">
                <dt className="text-subtle text-[11px] font-semibold tracking-[0.06em] uppercase">
                  {fact.label}
                </dt>
                <dd className="text-fg mt-0.5 text-[13px] font-bold">{fact.value}</dd>
              </div>
            ))}
          </dl>

          <ul className="mt-3.5 space-y-1.5">
            {step.points.map((point) => (
              <li
                key={point}
                className="text-subtle flex items-start gap-2 text-[13px] leading-snug"
              >
                <Check size={14} className="text-success mt-0.5 shrink-0" aria-hidden />
                <span>{point}</span>
              </li>
            ))}
          </ul>

          <div className="mt-auto pt-4">
            <div className="border-line flex flex-wrap items-center justify-between gap-2 border-t pt-3.5">
              {step.action && (
                <Link
                  href={step.action.href}
                  className="text-subtle hover:text-fg py-1.5 text-[14px] font-semibold transition-colors"
                >
                  {step.action.label}
                </Link>
              )}

              {next ? (
                <button
                  type="button"
                  onClick={() => go(index + 1)}
                  className="bg-fg text-canvas ml-auto inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-[14px] font-semibold transition hover:opacity-90"
                >
                  Next: {next.title}
                  <ArrowRight size={15} aria-hidden />
                </button>
              ) : (
                <Link
                  href="/jobs"
                  className="bg-accent ml-auto inline-flex items-center gap-2 rounded-xl px-4 py-2 text-[14px] font-semibold text-white transition hover:brightness-95"
                >
                  Start: search jobs
                  <ArrowRight size={15} aria-hidden />
                </Link>
              )}
            </div>
          </div>
        </div>

        <div className="bg-ink flex flex-col rounded-2xl p-5" aria-label="Preview">
          <div className="mb-3.5 flex items-center justify-between gap-2">
            <span className="text-[12px] font-semibold tracking-[0.12em] text-white/55 uppercase">
              Preview · Step {index + 1}
            </span>
          </div>
          <div className="flex-1">{step.preview}</div>
          <div className="mt-5">
            <div className="flex items-center justify-between gap-2 text-[13px] font-medium text-white/60">
              <span>
                Step {index + 1} of {total} · {step.title}
              </span>
              <span className="tabular-nums">{Math.round(((index + 1) / total) * 100)}%</span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10" aria-hidden>
              <div
                className="bg-accent h-full w-full origin-left rounded-full transition-transform duration-300 motion-reduce:transition-none"
                style={{ transform: `scaleX(${(index + 1) / total})` }}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
