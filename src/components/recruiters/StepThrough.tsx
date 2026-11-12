"use client";

import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, FileText, Ticket } from "lucide-react";
import SectionTitle from "./SectionTitle";

type Step = {
  title: string;
  time: string;
  you: string;
  us: string;
  preview: ReactNode;
};

function Chip({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-lg bg-white/10 px-2.5 py-1 text-[13px] font-medium text-white/85">
      {children}
    </span>
  );
}

function Example() {
  return (
    <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-semibold tracking-[0.12em] text-white/60 uppercase">
      Example
    </span>
  );
}

const SKILLS = [
  { name: "React", has: true },
  { name: "TypeScript", has: true },
  { name: "Accessibility", has: true },
  { name: "REST APIs", has: false },
];

const AREAS = [
  { label: "JS & logic", score: 84 },
  { label: "UI engineering", score: 82 },
  { label: "Accessibility", score: 83 },
  { label: "Communication", score: 85 },
];

const STEPS: Step[] = [
  {
    title: "Search",
    time: "Any time",
    you: "Type a role and set your experience.",
    us: "Show salary and the round you'll take on every job.",
    preview: (
      <>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[19px] font-bold text-white">Frontend Engineer</p>
            <p className="text-[14px] text-white/60">Northstar Labs · Bengaluru</p>
          </div>
          <p className="text-accent shrink-0 text-[16px] font-bold">₹8–10 LPA</p>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Chip>Bengaluru · Hybrid</Chip>
          <Chip>1–3 yrs</Chip>
        </div>
        <p className="mt-5 text-[12px] font-semibold tracking-[0.12em] text-white/50 uppercase">
          Your skills against this role
        </p>
        <ul className="mt-2 flex flex-wrap gap-2">
          {SKILLS.map((s) => (
            <li
              key={s.name}
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[13px] font-medium ${
                s.has ? "bg-success/20 text-white" : "border border-white/20 text-white/55"
              }`}
            >
              {s.has && <Check size={13} aria-hidden />}
              {s.name}
              {!s.has && <span className="sr-only">(missing)</span>}
            </li>
          ))}
        </ul>
        <p className="mt-4 text-[14px] font-semibold text-white">
          Fits your profile · 3 of 4 skills
        </p>
      </>
    ),
  },
  {
    title: "Add your resume once",
    time: "About 2 min",
    you: "Upload a PDF or Word resume, or your LinkedIn PDF.",
    us: "Read your experience and skills and fill your profile for you.",
    preview: (
      <>
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 text-white">
            <FileText size={20} aria-hidden />
          </span>
          <div>
            <p className="text-[16px] font-bold text-white">aarav-shah-resume.pdf</p>
            <p className="text-[13px] text-white/60">Read in a few seconds</p>
          </div>
        </div>
        <dl className="mt-4 divide-y divide-white/10 text-[14px]">
          {[
            ["Name", "Aarav Shah"],
            ["Experience", "2 yrs · Frontend"],
            ["Education", "B.Tech, 2024"],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-3 py-2">
              <dt className="text-white/55">{k}</dt>
              <dd className="font-semibold text-white">{v}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-3 flex flex-wrap gap-2">
          {["JavaScript", "React", "TypeScript", "Accessibility"].map((s) => (
            <Chip key={s}>{s}</Chip>
          ))}
        </div>
        <p className="mt-4 text-[14px] text-white/70">
          You check it and save. No typing it all out.
        </p>
      </>
    ),
  },
  {
    title: "Book your round",
    time: "About 1 min",
    you: "Pick online or a PW centre, then a day and time.",
    us: "Hold your seat and email the test link.",
    preview: (
      <>
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 text-white">
            <Ticket size={20} aria-hidden />
          </span>
          <div>
            <p className="text-[16px] font-bold text-white">Qualification round</p>
            <p className="text-[13px] text-white/60">Online from home</p>
          </div>
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-3 text-[14px]">
          {[
            ["When", "Sat · 11:00 AM"],
            ["Length", "60 min · 20 questions"],
            ["Pass code", "QR-7K2M-9XPA"],
            ["Device", "Laptop or desktop"],
          ].map(([k, v]) => (
            <div key={k} className="rounded-xl bg-white/5 p-3">
              <dt className="text-[12px] text-white/55">{k}</dt>
              <dd className="mt-0.5 font-semibold text-white">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-[14px] text-white/70">The link opens at your slot time.</p>
      </>
    ),
  },
  {
    title: "Take the round",
    time: "60 to 90 min",
    you: "Join on a laptop with your camera on. 20 questions online, 28 at a centre.",
    us: "Proctor it on LineupX and score you in each area.",
    preview: (
      <>
        <p className="text-[16px] font-bold text-white">PW centre round · 90 min</p>
        <ul className="mt-4 space-y-3">
          {AREAS.map((a) => (
            <li key={a.label}>
              <div className="flex justify-between text-[14px]">
                <span className="text-white/70">{a.label}</span>
                <span className="font-semibold text-white">{a.score}</span>
              </div>
              <div className="mt-1.5 h-1.5 rounded-full bg-white/10" aria-hidden>
                <div className="bg-accent h-full rounded-full" style={{ width: `${a.score}%` }} />
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-[14px] font-semibold text-white">Overall 84% · Level 3</p>
      </>
    ),
  },
  {
    title: "Apply and get your result",
    time: "After your round",
    you: "Apply to jobs at your level or below.",
    us: "Check your level on every job and send your passport with the application.",
    preview: (
      <>
        <p className="text-[12px] font-semibold tracking-[0.12em] text-white/50 uppercase">
          Your passport
        </p>
        <p className="text-[19px] font-bold text-white">Level 3 · HNT-FE-26-1048</p>
        <div className="mt-4 rounded-xl bg-white/5 p-4">
          <p className="text-[15px] font-semibold text-white">Frontend Engineer · Level 2 job</p>
          <p className="mt-2 flex items-center gap-2 text-[14px] font-semibold text-white">
            <span className="bg-success grid h-5 w-5 place-items-center rounded-full">
              <Check size={13} aria-hidden />
            </span>
            You can apply
          </p>
        </div>
        <p className="mt-4 text-[14px] text-white/70">
          The employer sees your level, scores and skills, not just a resume.
        </p>
      </>
    ),
  },
];

/** "How it works" with a stepper. Arrow keys move between steps while focus is inside. */
export default function StepThrough() {
  const [index, setIndex] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const step = STEPS[index] ?? STEPS[0]!;
  const next = STEPS[index + 1];
  const total = STEPS.length;

  function go(i: number, focus = false) {
    const target = Math.max(0, Math.min(total - 1, i));
    setIndex(target);
    const tab = tabs.current[target];
    if (focus) tab?.focus();
    tab?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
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
    }
  }

  return (
    <section
      id="how-it-works"
      aria-labelledby="how-heading"
      onKeyDown={onKeyDown}
      className="mt-16 scroll-mt-20"
    >
      <SectionTitle
        id="how-heading"
        title="How it works."
        rest="Five steps from search to result."
      />
      <p className="text-subtle mt-3 text-[16px] leading-relaxed">
        Step through it. Each step shows how long it takes and who does the work.
      </p>

      {/* Clips sideways only: the step list scrolls on small phones. No menus open in here. */}
      <div
        role="tablist"
        aria-label="Steps"
        className="-mx-4 mt-6 flex scroll-px-4 [scrollbar-width:none] gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0 [&::-webkit-scrollbar]:hidden"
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
              aria-controls="step-panel"
              tabIndex={active ? 0 : -1}
              onClick={() => go(i)}
              className={`flex w-[150px] shrink-0 items-start gap-2.5 rounded-xl border p-3 text-left transition-colors md:flex-1 ${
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
        className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 [&>*]:min-w-0"
      >
        <div className="border-line bg-surface rounded-2xl border p-5">
          <p className="text-subtle text-[14px] font-medium">
            Step {index + 1} of {total} · {step.time}
          </p>
          <h3 className="text-fg mt-1 text-[24px] font-bold tracking-tight">{step.title}</h3>

          <dl className="border-line divide-line mt-4 divide-y rounded-xl border">
            <div className="grid grid-cols-[84px_1fr] gap-3 p-3.5">
              <dt className="text-subtle text-[14px] font-semibold">You</dt>
              <dd className="text-fg text-[15px] leading-relaxed">{step.you}</dd>
            </div>
            <div className="grid grid-cols-[84px_1fr] gap-3 p-3.5">
              <dt className="text-subtle text-[14px] font-semibold">Job Space</dt>
              <dd className="text-fg text-[15px] leading-relaxed">{step.us}</dd>
            </div>
          </dl>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => go(index - 1)}
              disabled={index === 0}
              className="border-line text-fg hover:bg-canvas flex items-center gap-2 rounded-xl border px-4 py-3 text-[15px] font-semibold transition-colors disabled:opacity-40"
            >
              <ArrowLeft size={16} aria-hidden />
              Back
            </button>
            {next ? (
              <button
                type="button"
                onClick={() => go(index + 1)}
                className="bg-fg text-canvas flex min-w-0 flex-1 items-center justify-center gap-2 rounded-xl px-4 py-3 text-[15px] font-semibold transition-opacity hover:opacity-90"
              >
                <span className="text-center leading-snug">Next: {next.title}</span>
                <ArrowRight size={16} className="shrink-0" aria-hidden />
              </button>
            ) : (
              <Link
                href="/jobs"
                className="bg-accent flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-3 text-[15px] font-semibold text-white transition hover:brightness-95"
              >
                Start: search jobs
                <ArrowRight size={16} aria-hidden />
              </Link>
            )}
          </div>
          <p className="text-subtle mt-4 hidden text-[13px] md:block">
            Tip: use ← and → to move between steps.
          </p>
        </div>

        <div className="bg-ink flex min-h-[400px] flex-col rounded-2xl p-5" aria-label="Preview">
          <div className="mb-4 flex justify-end">
            <Example />
          </div>
          <div className="flex-1">{step.preview}</div>
          <div className="mt-6">
            <p className="text-[13px] font-medium text-white/60">
              Step {index + 1} of {total} · {step.title}
            </p>
            <div className="mt-2 h-1.5 rounded-full bg-white/10" aria-hidden>
              <div
                className="bg-accent h-full rounded-full transition-[width] duration-300"
                style={{ width: `${((index + 1) / total) * 100}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
