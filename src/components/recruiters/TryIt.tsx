"use client";

import { useEffect, useState } from "react";
import { Check, CircleAlert, Loader2 } from "lucide-react";
import SectionTitle from "./SectionTitle";
import { LEVEL_INFO, type LevelValue } from "@/lib/constants";
import { APPLICATIONS_PER_PASSPORT, PASSPORT_VALID_MONTHS } from "@/lib/qualify/rules";
import { jobLevel } from "@/lib/jobs/level";

/** From the design. Confirm the price with PW Skills before launch. */
const PREP_COURSE = {
  url: "https://pwskills.com",
  price: "₹1,999",
  was: "₹3,999",
  points: [
    "Practice rounds in the real format",
    "Drills for every scored area",
    "Live doubt sessions with mentors",
  ],
};

/** The same rule that sets a job's level from its salary. */
function levelForSalary(lpa: number): LevelValue {
  return jobLevel({ type: "FULL_TIME", salaryMax: Math.round(lpa * 100_000) })?.level ?? 1;
}

function SalaryCheck() {
  const [lpa, setLpa] = useState(4);
  const level = levelForSalary(lpa);
  const online = LEVEL_INFO[level].online;
  const apps = APPLICATIONS_PER_PASSPORT;

  return (
    <div className="border-line bg-surface rounded-2xl border p-5">
      <p className="text-fg text-[17px] font-semibold">Where would you qualify?</p>
      <label htmlFor="salary" className="text-subtle mt-4 flex items-baseline justify-between">
        <span className="text-[14px]">Role salary</span>
        <span className="text-fg text-[20px] font-bold">₹{lpa} LPA</span>
      </label>
      <input
        id="salary"
        type="range"
        min={2}
        max={20}
        step={0.5}
        value={lpa}
        onChange={(e) => setLpa(Number(e.target.value))}
        aria-valuetext={`₹${lpa} LPA`}
        className="accent-accent mt-3 w-full"
      />
      <div className="text-subtle flex justify-between text-[12px]" aria-hidden>
        <span>₹2L</span>
        <span>₹20L</span>
      </div>
      <div className="bg-canvas mt-4 rounded-xl p-4" aria-live="polite">
        <p className="text-fg text-[16px] font-bold">
          {online ? "Qualify online" : "Qualify at a PW centre"}
        </p>
        <p className="text-subtle mt-1 text-[14px] leading-relaxed">
          Level {level} job.{" "}
          {online ? "Online rounds reach Level 2." : "Only centre rounds reach Level 3."} {apps}{" "}
          applications, {PASSPORT_VALID_MONTHS} months.
        </p>
      </div>
    </div>
  );
}

function PrepOffer() {
  return (
    <div className="border-line bg-surface flex flex-col rounded-2xl border p-5">
      <p className="text-fg text-[17px] font-semibold">Walk in prepared</p>
      <div className="bg-canvas mt-4 flex-1 rounded-xl p-4">
        <p className="text-subtle text-[12px] font-semibold tracking-wide uppercase">
          PW Skills course
        </p>
        <p className="text-fg text-[19px] font-bold">HUNTER Prep</p>
        <p className="text-subtle text-[14px]">2-week live sprint</p>
        <ul className="mt-3 space-y-2">
          {PREP_COURSE.points.map((p) => (
            <li key={p} className="text-fg flex gap-2 text-[14px]">
              <Check size={16} className="text-success mt-0.5 shrink-0" aria-hidden />
              {p}
            </li>
          ))}
        </ul>
        <p className="mt-4 flex items-baseline gap-2">
          <span className="text-fg text-[22px] font-bold">{PREP_COURSE.price}</span>
          <s className="text-subtle text-[15px]">
            <span className="sr-only">was </span>
            {PREP_COURSE.was}
          </s>
        </p>
      </div>
      <a
        href={PREP_COURSE.url}
        target="_blank"
        rel="noopener noreferrer"
        className="border-line text-fg hover:bg-canvas mt-4 rounded-xl border py-3 text-center text-[15px] font-semibold transition-colors"
      >
        See the course
      </a>
    </div>
  );
}

type Status = "checking" | "ready" | "missing";

type Checks = {
  camera: Status;
  microphone: Status;
  fullscreen: Status;
  network: Status;
  laptop: Status;
};

const ROWS: { key: keyof Checks; label: string; missing: string }[] = [
  { key: "camera", label: "Camera", missing: "Not found" },
  { key: "microphone", label: "Microphone", missing: "Not found" },
  { key: "fullscreen", label: "Full screen", missing: "Not supported" },
  { key: "network", label: "Network", missing: "Too slow" },
  { key: "laptop", label: "Laptop or desktop", missing: "Use a laptop" },
];

/**
 * Checks this device without asking for permission: it only looks for a camera
 * and microphone, it never turns them on.
 */
function DeviceCheck() {
  const [checks, setChecks] = useState<Checks>({
    camera: "checking",
    microphone: "checking",
    fullscreen: "checking",
    network: "checking",
    laptop: "checking",
  });

  useEffect(() => {
    let cancelled = false;
    const ok = (v: boolean): Status => (v ? "ready" : "missing");

    const doc = document as Document & { webkitFullscreenEnabled?: boolean };
    const conn = (navigator as Navigator & { connection?: { effectiveType?: string } }).connection;
    const slow = conn?.effectiveType === "slow-2g" || conn?.effectiveType === "2g";
    const wide = window.matchMedia("(min-width: 1024px) and (pointer: fine)").matches;

    (async () => {
      let camera = false;
      let microphone = false;
      try {
        const devices = (await navigator.mediaDevices?.enumerateDevices()) ?? [];
        camera = devices.some((d) => d.kind === "videoinput");
        microphone = devices.some((d) => d.kind === "audioinput");
      } catch {
        // No media API (old browser or insecure page): treat as missing.
      }
      if (cancelled) return;
      setChecks({
        camera: ok(camera),
        microphone: ok(microphone),
        fullscreen: ok(Boolean(doc.fullscreenEnabled || doc.webkitFullscreenEnabled)),
        network: ok(navigator.onLine && !slow),
        laptop: ok(wide),
      });
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="bg-ink text-ink-fg rounded-2xl p-5 md:col-span-2 lg:col-span-1">
      <p className="text-[17px] font-semibold">Proctored on LineupX</p>
      <p className="text-ink-fg/65 mt-1 text-[14px]">
        Checking this device for the round. Nothing is turned on.
      </p>
      <ul className="mt-4 divide-y divide-white/10">
        {ROWS.map(({ key, label, missing }) => {
          const s = checks[key];
          return (
            <li key={key} className="flex items-center justify-between gap-3 py-3 text-[15px]">
              <span>{label}</span>
              <span
                className={`flex items-center gap-1.5 text-[14px] font-semibold ${
                  s === "ready"
                    ? "text-success"
                    : s === "missing"
                      ? "text-white/70"
                      : "text-white/50"
                }`}
              >
                {s === "checking" && <Loader2 size={15} className="animate-spin" aria-hidden />}
                {s === "ready" && <Check size={15} aria-hidden />}
                {s === "missing" && <CircleAlert size={15} aria-hidden />}
                {s === "checking" ? "Checking" : s === "ready" ? "Ready" : missing}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default function TryIt() {
  return (
    <section aria-labelledby="try-heading" className="mt-16">
      <SectionTitle id="try-heading" title="Try the product." rest="These are live." />
      <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 [&>*]:min-w-0">
        <SalaryCheck />
        <PrepOffer />
        <DeviceCheck />
      </div>
    </section>
  );
}
