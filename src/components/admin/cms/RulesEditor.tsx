"use client";

import { useState } from "react";
import {
  CmsSectionCard,
  CmsStringListEditor,
  CmsTextField,
  PublishedComparisonNote,
} from "@/components/admin/cms/CmsFieldRow";
import type { CmsRoundModeRules, CmsRulesConfig } from "@/lib/cms/types";

function SalaryStepsInput({
  steps,
  publishedSteps,
  onChange,
}: {
  steps: number[];
  publishedSteps: number[];
  onChange: (next: number[]) => void;
}) {
  const [text, setText] = useState(() => steps.join(", "));
  const joined = steps.join(", ");
  const [lastProp, setLastProp] = useState(joined);
  if (joined !== lastProp) {
    setLastProp(joined);
    setText(joined);
  }

  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <label htmlFor="rule-salarySteps" className="text-fg text-sm font-semibold">
          Salary filter steps (LPA)
        </label>
        <span className="text-subtle text-xs">/jobs filter chips</span>
      </div>
      <input
        id="rule-salarySteps"
        type="text"
        value={text}
        onChange={(e) => {
          const next = e.target.value;
          setText(next);
          const parsed = next
            .split(",")
            .map((s) => Math.round(Number(s.trim())))
            .filter((n) => Number.isInteger(n) && n >= 1 && n <= 100);
          if (parsed.length > 0) {
            const unique = [...new Set(parsed)];
            setLastProp(unique.join(", "));
            onChange(unique);
          }
        }}
        placeholder="e.g. 3, 5, 8, 12"
        className="ui-input mt-1.5 h-10 text-[14px]"
      />
      <p className="text-subtle mt-1 text-xs">Comma-separated integer LPA steps.</p>
      <PublishedComparisonNote publishedValue={publishedSteps.join(", ")} draftValue={joined} />
    </div>
  );
}

function intVal(raw: string, fallback: number, min = 1, max = 999): number {
  const n = Math.round(Number(raw));
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function RoundModeSection({
  title,
  modeKey,
  value,
  published,
  issues,
  onChange,
}: {
  title: string;
  modeKey: "onlineRound" | "centreRound";
  value: CmsRoundModeRules;
  published: CmsRoundModeRules;
  issues: { path: string; message: string }[];
  onChange: (next: CmsRoundModeRules) => void;
}) {
  const err = (f: string) => issues.find((i) => i.path === `rules.${modeKey}.${f}`)?.message;
  return (
    <CmsSectionCard
      title={title}
      description="Controls format badge, booking card counts, and IST time slots selectable by learners."
      whereUsed={["/qualify/book", "/qualify/[code]", "Admin Rounds"]}
    >
      <div className="grid gap-5 md:grid-cols-2">
        <CmsTextField
          id={`${modeKey}-title`}
          label="Round mode title"
          value={value.title}
          publishedValue={published.title}
          error={err("title")}
          onChange={(titleNext) => onChange({ ...value, title: titleNext })}
        />
        <CmsTextField
          id={`${modeKey}-questions`}
          label="Number of questions"
          type="number"
          min={5}
          max={200}
          value={value.questions}
          publishedValue={published.questions}
          error={err("questions")}
          onChange={(v) => onChange({ ...value, questions: intVal(v, value.questions, 5, 200) })}
        />
        <CmsTextField
          id={`${modeKey}-minutes`}
          label="Duration (minutes)"
          type="number"
          min={15}
          max={240}
          value={value.minutes}
          publishedValue={published.minutes}
          error={err("minutes")}
          onChange={(v) => onChange({ ...value, minutes: intVal(v, value.minutes, 15, 240) })}
        />
        <CmsTextField
          id={`${modeKey}-seats`}
          label="Seats per time slot"
          type="number"
          min={1}
          max={1000}
          value={value.seatsPerSlot}
          publishedValue={published.seatsPerSlot}
          error={err("seatsPerSlot")}
          onChange={(v) =>
            onChange({ ...value, seatsPerSlot: intVal(v, value.seatsPerSlot, 1, 1000) })
          }
        />
      </div>

      <CmsStringListEditor
        label="Daily IST time slots (HH:MM 24-hour format)"
        items={value.slots}
        publishedItems={published.slots}
        addLabel="Add time slot"
        placeholder="e.g. 14:30"
        onChange={(slots) => onChange({ ...value, slots })}
      />
      {err("slots") && (
        <p role="alert" className="text-danger text-xs font-medium">
          {err("slots")}
        </p>
      )}
    </CmsSectionCard>
  );
}

export default function RulesEditor({
  rules,
  publishedRules,
  issues,
  onChange,
}: {
  rules: CmsRulesConfig;
  publishedRules: CmsRulesConfig;
  issues: { path: string; message: string }[];
  onChange: (next: CmsRulesConfig) => void;
}) {
  const err = (f: string) => issues.find((i) => i.path === `rules.${f}`)?.message;

  return (
    <div className="space-y-5">
      <CmsSectionCard
        title="Passport & Reattempt Rules"
        description="Controls qualification cooldowns, passport expiration length, and active applications per passport."
        whereUsed={["/qualify/actions.ts", "Passport issuance", "/jobs/[id]/apply", "/passport"]}
      >
        <div className="grid gap-5 md:grid-cols-3">
          <CmsTextField
            id="rule-reattemptDays"
            label="Reattempt cooldown (days)"
            type="number"
            min={0}
            max={365}
            value={rules.reattemptDays}
            publishedValue={publishedRules.reattemptDays}
            error={err("reattemptDays")}
            hint="Counted from the day the result (or no-show) is declared, that day included. 7 means they can book again on the 8th day. Publishing recalculates eligibility for existing and future learners."
            onChange={(v) =>
              onChange({ ...rules, reattemptDays: intVal(v, rules.reattemptDays, 0, 365) })
            }
          />
          <CmsTextField
            id="rule-validMonths"
            label="Passport validity (months)"
            type="number"
            min={1}
            max={36}
            value={rules.passportValidMonths}
            publishedValue={publishedRules.passportValidMonths}
            error={err("passportValidMonths")}
            onChange={(v) =>
              onChange({
                ...rules,
                passportValidMonths: intVal(v, rules.passportValidMonths, 1, 36),
              })
            }
          />
          <CmsTextField
            id="rule-appsPerPassport"
            label="Applications per passport"
            type="number"
            min={1}
            max={50}
            value={rules.applicationsPerPassport}
            publishedValue={publishedRules.applicationsPerPassport}
            error={err("applicationsPerPassport")}
            onChange={(v) =>
              onChange({
                ...rules,
                applicationsPerPassport: intVal(v, rules.applicationsPerPassport, 1, 50),
              })
            }
          />
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          <CmsTextField
            id="rule-windowDays"
            label="Booking window (days ahead)"
            type="number"
            min={1}
            max={60}
            value={rules.bookingWindowDays}
            publishedValue={publishedRules.bookingWindowDays}
            error={err("bookingWindowDays")}
            onChange={(v) =>
              onChange({ ...rules, bookingWindowDays: intVal(v, rules.bookingWindowDays, 1, 60) })
            }
          />
          <CmsTextField
            id="rule-leadMin"
            label="Booking lead notice (minutes)"
            type="number"
            min={0}
            max={1440}
            value={rules.bookingLeadMinutes}
            publishedValue={publishedRules.bookingLeadMinutes}
            error={err("bookingLeadMinutes")}
            onChange={(v) =>
              onChange({
                ...rules,
                bookingLeadMinutes: intVal(v, rules.bookingLeadMinutes, 0, 1440),
              })
            }
          />
          <CmsTextField
            id="rule-earlyMin"
            label="Test link opens early (minutes)"
            type="number"
            min={0}
            max={120}
            value={rules.linkOpensEarlyMinutes}
            publishedValue={publishedRules.linkOpensEarlyMinutes}
            error={err("linkOpensEarlyMinutes")}
            onChange={(v) =>
              onChange({
                ...rules,
                linkOpensEarlyMinutes: intVal(v, rules.linkOpensEarlyMinutes, 0, 120),
              })
            }
          />
        </div>
      </CmsSectionCard>

      <CmsSectionCard
        title="Core Assessment Areas & Feed Limits"
        description="Defines the standard scored competency names and user panel feed/filter controls."
        whereUsed={["Passport score cards", "Admin result grading", "/ (Home)", "/jobs filters"]}
      >
        <CmsStringListEditor
          label="Core competency areas (displayed on Passport & Admin grading)"
          items={rules.areaLabels}
          publishedItems={publishedRules.areaLabels}
          addLabel="Add assessment area"
          placeholder="e.g. Problem Solving"
          onChange={(areaLabels) => onChange({ ...rules, areaLabels })}
        />

        <div className="grid gap-5 md:grid-cols-3">
          <SalaryStepsInput
            steps={rules.salaryFilterStepsLpa}
            publishedSteps={publishedRules.salaryFilterStepsLpa}
            onChange={(salaryFilterStepsLpa) => onChange({ ...rules, salaryFilterStepsLpa })}
          />
          <CmsTextField
            id="rule-freshJobsCount"
            label="Home Fresh jobs count"
            type="number"
            min={2}
            max={24}
            value={rules.freshJobsCount}
            publishedValue={publishedRules.freshJobsCount}
            onChange={(v) =>
              onChange({ ...rules, freshJobsCount: intVal(v, rules.freshJobsCount, 2, 24) })
            }
          />
          <CmsTextField
            id="rule-landingPreviewCount"
            label="Desktop jobs preview count"
            type="number"
            min={2}
            max={12}
            value={rules.landingPreviewCount}
            publishedValue={publishedRules.landingPreviewCount}
            onChange={(v) =>
              onChange({
                ...rules,
                landingPreviewCount: intVal(v, rules.landingPreviewCount, 2, 12),
              })
            }
          />
        </div>
      </CmsSectionCard>

      <RoundModeSection
        title="Online Proctored Round Format"
        modeKey="onlineRound"
        value={rules.onlineRound}
        published={publishedRules.onlineRound}
        issues={issues}
        onChange={(onlineRound) => onChange({ ...rules, onlineRound })}
      />

      <RoundModeSection
        title="PW Centre Round Format"
        modeKey="centreRound"
        value={rules.centreRound}
        published={publishedRules.centreRound}
        issues={issues}
        onChange={(centreRound) => onChange({ ...rules, centreRound })}
      />
    </div>
  );
}
