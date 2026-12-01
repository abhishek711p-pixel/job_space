"use client";

import { useEffect, useState } from "react";
import { Check, CircleAlert, Loader2 } from "lucide-react";
import SectionTitle from "./SectionTitle";
import { type LevelValue } from "@/lib/constants";
import { jobLevel } from "@/lib/jobs/level";
import { DEFAULT_CMS_CONFIG } from "@/lib/cms/defaults";
import { findLevelConfig, sortedLevels } from "@/lib/cms/helpers";
import type { CmsConfig } from "@/lib/cms/types";

function levelForSalary(lpa: number, cms: CmsConfig): LevelValue {
  return (
    jobLevel({ type: "FULL_TIME", salaryMax: Math.round(lpa * 100_000) }, cms.levels)?.level ?? 1
  );
}

const CARD = "rounded-2xl border border-white/10 bg-white/[0.04] p-5";

function SalaryCheck({ cms }: { cms: CmsConfig }) {
  const [lpa, setLpa] = useState(4);
  const levels = sortedLevels(cms.levels);
  const level = levelForSalary(lpa, cms);
  const online = findLevelConfig(levels, level).online;

  return (
    <div className={`${CARD} flex flex-col`}>
      <p className="text-[17px] font-semibold">Where would you qualify?</p>
      <label htmlFor="salary" className="mt-5 flex items-baseline justify-between gap-3">
        <span className="text-ink-fg/65 text-[14px]">Role salary</span>
        <span className="text-[22px] font-bold tabular-nums">₹{lpa} LPA</span>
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
        className="accent-accent mt-4 w-full"
      />
      <p className="mt-5 text-[17px] font-semibold" aria-live="polite">
        Level {level} · {online ? "qualify online" : "qualify at a PW centre"}
      </p>
      <p className="text-ink-fg/55 mt-1 text-[14px]">
        {cms.rules.applicationsPerPassport} applications · {cms.rules.passportValidMonths} months
      </p>
      <ol className="mt-auto grid grid-cols-3 gap-2 pt-6" aria-hidden>
        {levels.map((lvl) => (
          <li
            key={lvl.level}
            className={`rounded-xl px-3 py-2.5 text-[13px] transition-colors ${
              lvl.level === level ? "bg-accent text-white" : "text-ink-fg/55 bg-white/[0.06]"
            }`}
          >
            <span className="block font-semibold">Level {lvl.level}</span>
            {lvl.online ? "Online" : "PW centre"}
          </li>
        ))}
      </ol>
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
      } catch {}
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
    <div className={CARD}>
      <p className="text-[17px] font-semibold">Proctored assessment</p>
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

export default function TryIt({ cms = DEFAULT_CMS_CONFIG }: { cms?: CmsConfig }) {
  return (
    <section
      aria-labelledby="try-heading"
      className="text-ink-fg mt-16 rounded-3xl border border-white/10 bg-linear-to-br from-[#050506] via-[#121316] to-[#24262b] p-5 md:p-8"
    >
      <SectionTitle id="try-heading" title="Try the product." rest="These are live." dark />
      <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 [&>*]:min-w-0">
        <SalaryCheck cms={cms} />
        <DeviceCheck />
      </div>
    </section>
  );
}
