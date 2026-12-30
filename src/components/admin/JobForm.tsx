"use client";

import Link from "@/components/ui/Link";
import { useActionState, useCallback, useEffect, useRef, useState } from "react";
import LogoField from "@/components/admin/LogoField";
import CentrePicker from "@/components/admin/CentrePicker";
import SkillsTagInput from "@/components/admin/SkillsTagInput";
import JdUploadArea from "@/components/admin/JdUploadArea";
import type { ParsedJdFields } from "@/lib/admin/jd-parser";
import type { Centre } from "@/lib/qualify/centres";
import type { JobFormState } from "@/app/admin/actions";
import { formDataToValues } from "@/lib/admin/job-form";
import Select from "@/components/ui/Select";
import Dropdown from "@/components/ui/Dropdown";
import { findCategoryByName } from "@/lib/admin/category";
import type { LineupxAssessmentOption } from "@/lib/services/lineupx-rounds";
import {
  JOB_ROUND_MODE_LABELS,
  JOB_TYPE_LABELS,
  JOB_TYPES,
  WORK_MODE_LABELS,
  WORK_MODES,
} from "@/lib/constants";
import { jobLevel } from "@/lib/jobs/level";
import { DEFAULT_CMS_CONFIG } from "@/lib/cms/defaults";
import { findLevelConfig, passMarkText, sortedLevels } from "@/lib/cms/helpers";
import type { CmsLevelConfig } from "@/lib/cms/types";

type ExamModeOption = "ONLINE" | "CENTRE";

const EXAM_MODE_OPTIONS: readonly ExamModeOption[] = ["ONLINE", "CENTRE"];

const ROUND_MODE_DESCRIPTIONS: Record<ExamModeOption, string> = {
  ONLINE: "Taken online from home",
  CENTRE: "Taken in person at a PW centre",
};

function normalizeRoundMode(raw: string | undefined, centreIds?: string): ExamModeOption {
  if (raw === "CENTRE") return "CENTRE";
  if (raw === "BOTH" && Boolean(centreIds?.trim())) return "CENTRE";
  return "ONLINE";
}

const PAY_INPUTS = [
  "type",
  "salaryMinLpa",
  "salaryMaxLpa",
  "stipendMin",
  "stipendMax",
  "ppoCtcMinLpa",
  "ppoCtcMaxLpa",
] as const;
type PayInputs = Record<(typeof PAY_INPUTS)[number], string>;

const AUTOSAVE_DEBOUNCE_MS = 800;

function num(v: string, scale = 1): number | null {
  const n = Number(v);
  return v.trim() === "" || !Number.isFinite(n) ? null : Math.round(n * scale);
}

function levelOf(p: PayInputs, levels: readonly CmsLevelConfig[]) {
  return jobLevel(
    {
      type: p.type,
      salaryMin: num(p.salaryMinLpa, 100_000),
      salaryMax: num(p.salaryMaxLpa, 100_000),
      stipendMin: num(p.stipendMin),
      stipendMax: num(p.stipendMax),
      ppoCtcMin: num(p.ppoCtcMinLpa, 100_000),
      ppoCtcMax: num(p.ppoCtcMaxLpa, 100_000),
    },
    levels,
  );
}

function payFromValues(values: Record<string, string>): PayInputs {
  return Object.fromEntries(
    PAY_INPUTS.map((k) => [k, k === "type" ? values[k] || JOB_TYPES[0] : (values[k] ?? "")]),
  ) as PayInputs;
}

function readDraft(key: string): Record<string, string> | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    const entries = Object.entries(parsed).filter(
      (entry): entry is [string, string] => typeof entry[1] === "string",
    );
    return Object.fromEntries(entries);
  } catch {
    return null;
  }
}

function writeDraft(key: string, values: Record<string, string>): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(values));
    return true;
  } catch {
    return false;
  }
}

function removeDraft(key: string) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore storage errors (e.g. private mode or disabled storage).
  }
}

type Props = {
  mode: "create" | "edit";
  jobId?: string;
  draftId?: string;
  action: (prev: JobFormState, formData: FormData) => Promise<JobFormState>;
  categories: { slug: string; name: string }[];
  centres: Centre[];
  assessments?: LineupxAssessmentOption[];
  assessmentsAvailable?: boolean;
  initialValues: Record<string, string>;
  levels?: readonly CmsLevelConfig[];
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="border-line bg-surface rounded-lg border p-4 md:p-6">
      <legend className="text-subtle float-left mb-4 w-full text-sm font-semibold tracking-wide uppercase">
        {title}
      </legend>
      <div className="clear-both grid gap-x-4 gap-y-5 sm:grid-cols-2 [&>*]:min-w-0">{children}</div>
    </fieldset>
  );
}

const PUBLISH_REQUIRED_FIELDS = new Set(["title", "summary", "companyName", "industry", "type", "workMode", "city"]);

function Field({
  label,
  name,
  hint,
  error,
  wide,
  children,
}: {
  label: string;
  name: string;
  hint?: string;
  error?: string;
  wide?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className={wide ? "min-w-0 sm:col-span-2" : "min-w-0"}>
      <label htmlFor={name} className="text-fg mb-1.5 block text-sm font-medium">
        {label}
        {PUBLISH_REQUIRED_FIELDS.has(name) && <span className="text-danger ml-1" aria-label="required for publishing">*</span>}
      </label>
      {children}
      {hint && !error && <p className="text-subtle mt-1.5 text-xs leading-relaxed">{hint}</p>}
      {error && (
        <p id={`${name}-error`} className="text-danger mt-1.5 text-xs font-medium">
          {error}
        </p>
      )}
    </div>
  );
}

function IndustryCategoryField({ categories, initialSlug, invalid, onChange }: {
  categories: { slug: string; name: string }[];
  initialSlug: string;
  invalid: boolean;
  onChange: () => void;
}) {
  const [slug, setSlug] = useState(initialSlug);
  return <Dropdown
    id="industry"
    name="categorySlug"
    label="Industry / Category"
    value={slug}
    options={[{ value: "", label: "Select category" }, ...categories.map((category) => ({ value: category.slug, label: category.name }))]}
    onChange={(next) => { setSlug(next); onChange(); }}
    triggerClassName={`ui-input w-full justify-between ${invalid ? "border-danger" : ""} ${slug ? "" : "text-subtle"}`}
    menuClassName="w-full"
    invalid={invalid}
    describedBy={invalid ? "industry-error" : undefined}
  />;
}

function Checkbox({ name, label, checked }: { name: string; label: string; checked: boolean }) {
  return (
    <label className="text-fg flex min-h-11 cursor-pointer items-center gap-2.5 text-[15px] sm:mt-6">
      <input name={name} type="checkbox" defaultChecked={checked} className="ui-checkbox" />
      {label}
    </label>
  );
}

export default function JobForm({
  mode,
  jobId,
  draftId,
  action,
  categories,
  centres,
  assessments = [],
  assessmentsAvailable = true,
  initialValues,
  levels = DEFAULT_CMS_CONFIG.levels,
}: Props) {
  const draftKey = draftId ? `jobform:saved:${draftId}` : mode === "create" ? "jobform:new" : `jobform:${jobId ?? "edit"}`;
  const formRef = useRef<HTMLFormElement>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const submittingRef = useRef(false);

  const [draftValues, setDraftValues] = useState<Record<string, string> | null>(null);
  const [draftRestored, setDraftRestored] = useState(false);
  const [formVersion, setFormVersion] = useState(0);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved">("idle");
  const [submitIntent, setSubmitIntent] = useState<"save" | "draft" | "archive">("save");

  const clearPendingSave = useCallback(() => {
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
  }, []);

  const [state, formAction, pending] = useActionState(
    async (prev: JobFormState, formData: FormData): Promise<JobFormState> => {
      clearPendingSave();
      submittingRef.current = true;
      try {
        const result = await action(prev, formData);
        if (result?.message || result?.fieldErrors) {
          submittingRef.current = false;
          return result;
        }
        removeDraft(draftKey);
        submittingRef.current = false;
        return result;
      } catch (err) {
        const isRedirect =
          typeof err === "object" &&
          err !== null &&
          "digest" in err &&
          typeof (err as { digest?: unknown }).digest === "string" &&
          (err as { digest: string }).digest.startsWith("NEXT_REDIRECT");
        if (isRedirect) {
          removeDraft(draftKey);
        } else {
          submittingRef.current = false;
        }
        throw err;
      }
    },
    {},
  );

  // Declared before the draft effect below, which restores pay & roundMode from the draft.
  const [pay, setPay] = useState<PayInputs>(() => payFromValues(initialValues));
  const [roundMode, setRoundMode] = useState<ExamModeOption>(() =>
    normalizeRoundMode(initialValues.roundMode, initialValues.centreIds),
  );
  const [assessmentId, setAssessmentId] = useState<string>(
    () => initialValues.lineupxAssessmentId ?? "",
  );

  // Local-only draft stored in browser localStorage (never saved to the DB).
  useEffect(() => {
    const restored = readDraft(draftKey);
    if (!restored) return;
    queueMicrotask(() => {
      setDraftValues(restored);
      setDraftRestored(true);
      setPay(payFromValues(restored));
      if (restored.roundMode) {
        setRoundMode(normalizeRoundMode(restored.roundMode, restored.centreIds));
      }
      if ("lineupxAssessmentId" in restored) {
        setAssessmentId(restored.lineupxAssessmentId ?? "");
      }
      setFormVersion((v) => v + 1);
    });
  }, [draftKey]);

  useEffect(() => {
    return () => {
      clearPendingSave();
      if (submittingRef.current) {
        removeDraft(draftKey);
      }
    };
  }, [clearPendingSave, draftKey]);

  const scheduleSave = useCallback(() => {
    clearPendingSave();
    setSaveStatus("saving");
    saveTimerRef.current = setTimeout(() => {
      saveTimerRef.current = null;
      if (!formRef.current) return;
      const serialized = formDataToValues(new FormData(formRef.current));
      setSaveStatus(writeDraft(draftKey, serialized) ? "saved" : "idle");
    }, AUTOSAVE_DEBOUNCE_MS);
  }, [clearPendingSave, draftKey]);

  const activeValues = state.values ?? draftValues ?? initialValues;
  const value = (name: string) => activeValues[name] ?? "";
  const error = (name: string) => state.fieldErrors?.[name]?.[0];
  const a11y = (name: string, errorId = `${name}-error`) =>
    error(name) ? { "aria-invalid": true, "aria-describedby": errorId } : {};

  const [payKey, setPayKey] = useState(state.submittedAt);
  if (payKey !== state.submittedAt) {
    setPayKey(state.submittedAt);
    const nextValues = state.values ?? initialValues;
    setPay(payFromValues(nextValues));
    setRoundMode(normalizeRoundMode(nextValues.roundMode, nextValues.centreIds));
    setAssessmentId(nextValues.lineupxAssessmentId ?? "");
  }
  const level = levelOf(pay, levels);
  const internship = pay.type === "INTERNSHIP";

  const industryError = error("industry") ?? error("categorySlug");
  const initialCategorySlug = categories.find((c) => c.slug === value("categorySlug"))?.slug ??
    findCategoryByName(categories, value("industry") || value("newCategoryName"))?.slug ?? "";

  const joiningHint =
    !value("joiningTimeline") && initialValues.joiningTimelineLegacy
      ? `Previous value: "${initialValues.joiningTimelineLegacy}". Enter working days to update.`
      : undefined;

  function discardDraft() {
    clearPendingSave();
    removeDraft(draftKey);
    setDraftValues(null);
    setDraftRestored(false);
    setSaveStatus("idle");
    setPay(payFromValues(initialValues));
    setRoundMode(normalizeRoundMode(initialValues.roundMode, initialValues.centreIds));
    setAssessmentId(initialValues.lineupxAssessmentId ?? "");
    setFormVersion((v) => v + 1);
  }

  const handleApplyJdFields = useCallback(
    (parsed: { text: string; fields: ParsedJdFields; extractedCount: number }) => {
      const current = formRef.current
        ? formDataToValues(new FormData(formRef.current))
        : activeValues;

      const updated: Record<string, string> = {
        ...current,
        description: parsed.text,
      };

      for (const [k, v] of Object.entries(parsed.fields)) {
        if (v != null && v !== "") {
          updated[k] = String(v);
        }
      }

      const updatedPay = payFromValues(updated);
      setPay(updatedPay);
      setDraftValues(updated);
      writeDraft(draftKey, updated);
      setFormVersion((v) => v + 1);
    },
    [activeValues, draftKey],
  );

  return (
    <form
      ref={formRef}
      key={`${state.submittedAt ?? 0}-${formVersion}`}
      action={formAction}
      className="space-y-6"
      noValidate
      onInput={scheduleSave}
      onChange={(e) => {
        const t: EventTarget = e.target;
        if (
          (t instanceof HTMLInputElement || t instanceof HTMLSelectElement) &&
          (PAY_INPUTS as readonly string[]).includes(t.name)
        ) {
          setPay((p) => ({ ...p, [t.name]: t.value }));
        }
        scheduleSave();
      }}
    >
      {draftRestored && (
        <div
          role="status"
          className="border-line bg-surface flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm"
        >
          <span className="text-fg font-medium">Draft restored</span>
          <button
            type="button"
            onClick={discardDraft}
            className="border-line text-fg hover:bg-canvas rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors"
          >
            Discard
          </button>
        </div>
      )}

      {state.message && (
        <p
          role="alert"
          className="border-danger/30 bg-danger-soft text-danger rounded-xl border px-4 py-3 text-sm font-medium"
        >
          {state.message}
        </p>
      )}

      <p className="text-subtle text-sm"><span className="text-danger">*</span> Required to publish. Only a job title is needed to save a draft.</p>
      <Section title="Basics">
        <Field label="Job title" name="title" error={error("title")} wide>
          <input
            id="title"
            name="title"
            defaultValue={value("title")}
            required
            className="ui-input"
            placeholder="Frontend Engineer"
            {...a11y("title")}
          />
        </Field>
        <Field
          label="Short summary"
          name="summary"
          hint="One or two lines shown on job cards."
          error={error("summary")}
          wide
        >
          <input
            id="summary"
            name="summary"
            defaultValue={value("summary")}
            required
            className="ui-input"
            placeholder="Own reusable UI for a small product team."
            {...a11y("summary")}
          />
        </Field>
        <Field label="Job Description (JD)" name="description" error={error("description")} wide>
          <p className="text-subtle mb-2 text-sm">For publishing, describe the role, responsibilities, qualifications and hours. The summary, description and responsibilities together need at least 10 words and 60 characters.</p>
          <JdUploadArea
            defaultValue={value("description")}
            categories={categories}
            error={error("description")}
            a11yProps={a11y("description")}
            onApplyFields={handleApplyJdFields}
            onChangeText={scheduleSave}
          />
        </Field>
      </Section>

      <Section title="Company">
        <Field
          label="Company name"
          name="companyName"
          hint="Existing companies are reused by name."
          error={error("company")}
        >
          <input
            id="companyName"
            name="companyName"
            defaultValue={value("companyName")}
            required
            className="ui-input"
            placeholder="Northstar Labs"
            {...a11y("company")}
          />
        </Field>
        {/* Letter tiles are neutral on the site now; the stored colour is kept as is. */}
        <input type="hidden" name="logoColor" value={value("logoColor") || "#2A2E33"} />
        <div className="min-w-0 sm:col-span-2">
          <LogoField
            currentUrl={value("logoUrl") || undefined}
            companyName={value("companyName")}
            color={value("logoColor") || "#2A2E33"}
            error={error("logo")}
          />
        </div>
        <Checkbox name="verified" label="Verified employer" checked={value("verified") === "on"} />
        <Field label="About the company" name="companyDescription" error={error("company")} wide>
          <textarea
            id="companyDescription"
            name="companyDescription"
            rows={3}
            defaultValue={value("companyDescription")}
            className="ui-input"
            placeholder="K-12 tutoring company running hybrid centres and online classes."
            {...a11y("company")}
          />
        </Field>
        <Field label="Founded (year)" name="foundedYear" error={error("company")}>
          <input
            id="foundedYear"
            name="foundedYear"
            type="number"
            min="1800"
            max="2100"
            defaultValue={value("foundedYear")}
            className="ui-input"
            placeholder="2014"
            {...a11y("company")}
          />
        </Field>
        <Field label="Team size" name="teamSize" error={error("company")}>
          <input
            id="teamSize"
            name="teamSize"
            defaultValue={value("teamSize")}
            className="ui-input"
            placeholder="500–1000"
            {...a11y("company")}
          />
        </Field>
        <Field label="Website" name="website" error={error("company")} wide>
          <input
            id="website"
            name="website"
            defaultValue={value("website")}
            className="ui-input"
            placeholder="brightpath.in"
            {...a11y("company")}
          />
        </Field>
      </Section>

      <Section title="Role">
        <Field
          label="Industry / Category"
          name="industry"
          hint="Choose a category from the Categories panel."
          error={industryError}
        >
          <IndustryCategoryField categories={categories} initialSlug={initialCategorySlug} invalid={Boolean(industryError)} onChange={scheduleSave} />
        </Field>
        <Field label="Job type" name="type" error={error("type")}>
          <Select id="type" name="type" defaultValue={value("type")} {...a11y("type")}>
            {JOB_TYPES.map((t) => (
              <option key={t} value={t}>
                {JOB_TYPE_LABELS[t]}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Work mode" name="workMode" error={error("workMode")}>
          <Select
            id="workMode"
            name="workMode"
            defaultValue={value("workMode")}
            {...a11y("workMode")}
          >
            {WORK_MODES.map((m) => (
              <option key={m} value={m}>
                {WORK_MODE_LABELS[m]}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="City" name="city" hint='Use "Remote" for remote jobs.' error={error("city")}>
          <input
            id="city"
            name="city"
            defaultValue={value("city")}
            required
            className="ui-input"
            placeholder="Bengaluru"
            {...a11y("city")}
          />
        </Field>
        <Field label="Min experience (years)" name="expMin" error={error("expMin")}>
          <input
            id="expMin"
            name="expMin"
            type="number"
            min="0"
            max="40"
            defaultValue={value("expMin")}
            className="ui-input"
            {...a11y("expMin")}
          />
        </Field>
        <Field label="Max experience (years)" name="expMax" error={error("expMax")}>
          <input
            id="expMax"
            name="expMax"
            type="number"
            min="0"
            max="40"
            defaultValue={value("expMax")}
            className="ui-input"
            {...a11y("expMax")}
          />
        </Field>
        <Field
          label="Openings"
          name="openings"
          hint="How many people the company will hire for this role."
          error={error("openings")}
        >
          <input
            id="openings"
            name="openings"
            type="number"
            min="1"
            step="1"
            defaultValue={value("openings")}
            className="ui-input"
            placeholder="5"
            {...a11y("openings")}
          />
        </Field>
        <Checkbox name="fresher" label="Open to freshers" checked={value("fresher") === "on"} />
        <Field
          label="Skills"
          name="skills"
          hint="Press Enter or comma to add up to 20 skills. Learners see them as you write them: a learner who is not selected sees each one checked against their profile, with PW Skills courses for the ones they miss."
          error={error("skills")}
          wide
        >
          <SkillsTagInput
            id="skills"
            name="skills"
            initialValue={value("skills")}
            invalid={Boolean(error("skills"))}
            describedBy={error("skills") ? "skills-error" : undefined}
            onValueChange={scheduleSave}
          />
        </Field>
      </Section>

      <Section title="Qualification round">
        <div className="min-w-0 sm:col-span-2">
          <LevelBox level={level} levels={levels} compact />
        </div>
        <Field
          label="LineupX assessment (optional)"
          name="lineupxAssessmentId"
          hint={
            !assessmentsAvailable
              ? "Couldn't load assessments from LineupX right now. Leave on Auto-match or try again shortly."
              : assessmentId && !assessments.some((a) => a.assessmentId === assessmentId)
                ? "The previously selected assessment is no longer active in LineupX. Pick an active test or switch to Auto-match."
                : "Optional. If you pick an assessment, every candidate for this job takes that exact test. Leave on Auto-match to match by role and skills."
          }
          error={error("lineupxAssessmentId")}
          wide
        >
          <Dropdown
            name="lineupxAssessmentId"
            label="LineupX assessment"
            value={assessmentId}
            onChange={(next) => {
              setAssessmentId(next);
              queueMicrotask(() => scheduleSave());
            }}
            options={[
              { value: "", label: "Auto-match (default)" },
              ...assessments.map((a) => {
                const meta = [
                  a.domains[0],
                  a.durationMinutes ? `${a.durationMinutes} min` : "",
                ]
                  .filter(Boolean)
                  .join(" · ");
                return {
                  value: a.assessmentId,
                  label: meta ? `${a.name} (${meta})` : a.name,
                };
              }),
              ...(assessmentId && !assessments.some((a) => a.assessmentId === assessmentId)
                ? [
                    {
                      value: assessmentId,
                      label: `Saved assessment (${assessmentId.slice(0, 8)}…) — unavailable in LineupX`,
                    },
                  ]
                : []),
            ]}
            triggerClassName="ui-input flex w-full items-center justify-between text-left"
            menuClassName="w-full"
          />
        </Field>
        <div className="min-w-0 sm:col-span-2">
          <input type="hidden" name="roundMode" value={roundMode} />
          <p className="text-fg mb-2 text-sm font-medium">Exam mode <span className="text-danger" aria-label="required for publishing">*</span></p>
          <div role="radiogroup" aria-label="Exam mode" className="grid gap-2.5 sm:grid-cols-2">
            {EXAM_MODE_OPTIONS.map((m) => {
              const selected = roundMode === m;
              return (
                <button
                  key={m}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => {
                    setRoundMode(m);
                    queueMicrotask(() => scheduleSave());
                  }}
                  className={`rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                    selected
                      ? "border-fg bg-canvas ring-fg/10 ring-1"
                      : "border-line bg-surface hover:bg-canvas"
                  }`}
                >
                  <span className="text-fg block text-sm font-semibold">
                    {JOB_ROUND_MODE_LABELS[m]}
                  </span>
                  <span className="text-subtle mt-0.5 block text-xs">
                    {ROUND_MODE_DESCRIPTIONS[m]}
                  </span>
                </button>
              );
            })}
          </div>
          {error("roundMode") && (
            <p className="text-danger mt-1.5 text-xs font-medium">{error("roundMode")}</p>
          )}
        </div>
        {roundMode === "ONLINE" ? (
          <div className="min-w-0 sm:col-span-2">
            <p className="border-line bg-canvas text-subtle rounded-xl border px-4 py-3 text-sm">
              Candidates take this qualification round online from home. No PW centres needed.
            </p>
            {error("centreIds") && (
              <p id="centreIds-error" className="text-danger mt-1.5 text-xs font-medium">
                {error("centreIds")}
              </p>
            )}
          </div>
        ) : (
          <div className="min-w-0 sm:col-span-2">
            <p className="text-fg mb-2 text-sm font-medium">PW centres <span className="text-danger" aria-label="required for publishing">*</span></p>
            <CentrePicker
              centres={centres}
              initial={value("centreIds").split(",").filter(Boolean)}
              error={error("centreIds")}
              onChange={scheduleSave}
            />
          </div>
        )}
      </Section>

      <Section title="Team and joining">
        <Field
          label="Team"
          name="teamDescription"
          hint="Leave empty to show: You join the [title] team at [company]."
          error={error("teamDescription")}
          wide
        >
          <textarea
            id="teamDescription"
            name="teamDescription"
            rows={2}
            defaultValue={value("teamDescription")}
            className="ui-input"
            placeholder="You join the mobile team that builds the student app."
            {...a11y("teamDescription")}
          />
        </Field>
        <Field
          label="Reports to"
          name="reportsTo"
          hint='Leave empty to show "Hiring manager".'
          error={error("reportsTo")}
        >
          <input
            id="reportsTo"
            name="reportsTo"
            defaultValue={value("reportsTo")}
            className="ui-input"
            placeholder="Engineering manager"
            {...a11y("reportsTo")}
          />
        </Field>
        <Field
          label="Joining (working days)"
          name="joiningTimeline"
          hint={joiningHint}
          error={error("joiningTimeline")}
        >
          <input
            id="joiningTimeline"
            name="joiningTimeline"
            type="number"
            min="0"
            step="1"
            defaultValue={value("joiningTimeline")}
            className="ui-input"
            placeholder="15"
            {...a11y("joiningTimeline")}
          />
        </Field>
      </Section>

      <Section title="What the job involves">
        <Field
          label="What you'll do"
          name="responsibilities"
          hint="One per line."
          error={error("responsibilities")}
          wide
        >
          <textarea
            id="responsibilities"
            name="responsibilities"
            rows={4}
            defaultValue={value("responsibilities")}
            className="ui-input"
            placeholder="Build screens for the student app"
            {...a11y("responsibilities")}
          />
        </Field>
        <Field
          label="Must haves"
          name="mustHaves"
          hint="One per line. Leave empty to build them from skills."
          error={error("mustHaves")}
          wide
        >
          <textarea
            id="mustHaves"
            name="mustHaves"
            rows={4}
            defaultValue={value("mustHaves")}
            className="ui-input"
            placeholder="React Native in real work or projects"
            {...a11y("mustHaves")}
          />
        </Field>
        <Field
          label="Good to haves"
          name="goodToHaves"
          hint="One per line."
          error={error("goodToHaves")}
          wide
        >
          <textarea
            id="goodToHaves"
            name="goodToHaves"
            rows={3}
            defaultValue={value("goodToHaves")}
            className="ui-input"
            placeholder="Published an app on the Play Store"
            {...a11y("goodToHaves")}
          />
        </Field>
        <Field label="Qualification year" name="education" error={error("education")} wide>
          <input
            id="education"
            name="education"
            type="text"
            defaultValue={value("education")}
            className="ui-input"
            placeholder="2025, 2026"
            {...a11y("education")}
          />
        </Field>
      </Section>

      <Section title="Pay">
        <div className="min-w-0 sm:col-span-2">
          <LevelBox level={level} levels={levels} />
        </div>
        <Field
          label="Package"
          name="packageText"
          hint="Optional display text, e.g. 6 LPA or 4–7 LPA"
          error={error("packageText")}
          wide
        >
          <input
            id="packageText"
            name="packageText"
            defaultValue={value("packageText")}
            className="ui-input"
            placeholder="6 LPA"
            {...a11y("packageText")}
          />
        </Field>
        {!internship && (
          <>
            <Field
              label="Min salary (LPA)"
              name="salaryMinLpa"
              hint="8.5 means ₹8.5 LPA"
              error={error("salaryMin")}
            >
              <input
                id="salaryMinLpa"
                name="salaryMinLpa"
                type="number"
                step="0.1"
                min="0"
                defaultValue={value("salaryMinLpa")}
                className="ui-input"
                placeholder="8"
                {...a11y("salaryMin")}
              />
            </Field>
            <Field label="Max salary (LPA)" name="salaryMaxLpa" error={error("salaryMax")}>
              <input
                id="salaryMaxLpa"
                name="salaryMaxLpa"
                type="number"
                step="0.1"
                min="0"
                defaultValue={value("salaryMaxLpa")}
                className="ui-input"
                placeholder="10"
                {...a11y("salaryMax")}
              />
            </Field>
          </>
        )}
        {internship && (
          <>
            <Field label="Min stipend (₹ per month)" name="stipendMin" error={error("stipendMin")}>
              <input
                id="stipendMin"
                name="stipendMin"
                type="number"
                step="500"
                min="0"
                defaultValue={value("stipendMin")}
                className="ui-input"
                placeholder="20000"
                {...a11y("stipendMin")}
              />
            </Field>
            <Field label="Max stipend (₹ per month)" name="stipendMax" error={error("stipendMax")}>
              <input
                id="stipendMax"
                name="stipendMax"
                type="number"
                step="500"
                min="0"
                defaultValue={value("stipendMax")}
                className="ui-input"
                placeholder="25000"
                {...a11y("stipendMax")}
              />
            </Field>
          </>
        )}
        {internship && (
          <>
            <Field
              label="PPO salary min (LPA)"
              name="ppoCtcMinLpa"
              hint="Pre-placement offer after the internship. Leave empty if there is none."
              error={error("ppoCtcMin")}
            >
              <input
                id="ppoCtcMinLpa"
                name="ppoCtcMinLpa"
                type="number"
                step="0.1"
                min="0"
                defaultValue={value("ppoCtcMinLpa")}
                className="ui-input"
                placeholder="6"
                {...a11y("ppoCtcMin")}
              />
            </Field>
            <Field label="PPO salary max (LPA)" name="ppoCtcMaxLpa" error={error("ppoCtcMax")}>
              <input
                id="ppoCtcMaxLpa"
                name="ppoCtcMaxLpa"
                type="number"
                step="0.1"
                min="0"
                defaultValue={value("ppoCtcMaxLpa")}
                className="ui-input"
                placeholder="8"
                {...a11y("ppoCtcMax")}
              />
            </Field>
          </>
        )}
        <Field label="Fixed pay min (LPA)" name="fixedPayMinLpa" error={error("fixedPayMin")}>
          <input
            id="fixedPayMinLpa"
            name="fixedPayMinLpa"
            type="number"
            step="0.1"
            min="0"
            defaultValue={value("fixedPayMinLpa")}
            className="ui-input"
            placeholder="2.2"
            {...a11y("fixedPayMin")}
          />
        </Field>
        <Field label="Fixed pay max (LPA)" name="fixedPayMaxLpa" error={error("fixedPayMax")}>
          <input
            id="fixedPayMaxLpa"
            name="fixedPayMaxLpa"
            type="number"
            step="0.1"
            min="0"
            defaultValue={value("fixedPayMaxLpa")}
            className="ui-input"
            placeholder="2.7"
            {...a11y("fixedPayMax")}
          />
        </Field>
        <Field label="Variable pay" name="variablePay" error={error("variablePay")}>
          <input
            id="variablePay"
            name="variablePay"
            defaultValue={value("variablePay")}
            className="ui-input"
            placeholder="Up to 10%"
            {...a11y("variablePay")}
          />
        </Field>
        <Field
          label="Benefits"
          name="benefits"
          hint="One per line as: Title | Detail. Icons are picked from the title."
          error={error("benefits")}
          wide
        >
          <textarea
            id="benefits"
            name="benefits"
            rows={4}
            defaultValue={value("benefits")}
            className="ui-input"
            placeholder="Health insurance | For full-time staff"
            {...a11y("benefits")}
          />
        </Field>
      </Section>

      <Section title="Applications">
        <input type="hidden" name="audience" value="PUBLIC" />
        <Field label="How people apply" name="applicationMode" error={error("applicationMode")}>
          <Select
            id="applicationMode"
            name="applicationMode"
            defaultValue={value("applicationMode") || "IN_PORTAL"}
          >
            <option value="IN_PORTAL">On Job Space</option>
            <option value="EXTERNAL">On the company&apos;s site</option>
          </Select>
        </Field>
        <Field
          label="External apply link"
          name="externalUrl"
          hint="Required when people apply on the company's site."
          error={error("externalUrl")}
        >
          <input
            id="externalUrl"
            name="externalUrl"
            type="url"
            defaultValue={value("externalUrl")}
            className="ui-input"
            placeholder="https://company.com/careers/123"
            {...a11y("externalUrl")}
          />
        </Field>
        <Field label="Application deadline" name="deadline" error={error("deadline")}>
          <input
            id="deadline"
            name="deadline"
            type="date"
            defaultValue={value("deadline")}
            className="ui-input"
            {...a11y("deadline")}
          />
        </Field>
        {mode === "edit" && (
          <Field label="Status" name="status" error={error("status")}>
            <Select id="status" name="status" defaultValue={value("status")}>
              <option value="PUBLISHED">Published</option>
              <option value="CLOSED">Closed</option>
            </Select>
          </Field>
        )}
      </Section>

      <div className="border-line bg-surface/95 flex flex-wrap items-center justify-end gap-2 rounded-lg border px-3 py-2 shadow-sm backdrop-blur md:sticky md:bottom-3 md:z-20 md:ml-auto md:w-fit">
        {saveStatus !== "idle" && (
          <span
            className="text-subtle mr-auto px-1.5 text-xs font-medium md:mr-2"
            aria-live="polite"
          >
            {saveStatus === "saving" ? "Saving…" : "Saved just now"}
          </span>
        )}
        <Link
          href={draftId ? "/admin/jobs/drafts" : "/admin/jobs"}
          className="border-line text-fg hover:bg-canvas inline-flex h-9 items-center rounded-xl border px-3.5 text-sm font-semibold transition-colors"
        >
          Cancel
        </Link>
        <button
          type="submit"
          name="intent"
          value="draft"
          disabled={pending}
          onClick={() => setSubmitIntent("draft")}
          className="border-line bg-surface text-fg hover:bg-canvas inline-flex h-9 items-center rounded-xl border px-3.5 text-sm font-semibold transition-colors disabled:opacity-60"
        >
          {pending && submitIntent === "draft" ? "Saving draft…" : "Save as draft"}
        </button>
        {mode === "edit" && (
          <button
            type="submit"
            name="intent"
            value="archive"
            disabled={pending}
            onClick={() => setSubmitIntent("archive")}
            className="border-line bg-canvas text-subtle hover:text-danger hover:border-danger/30 inline-flex h-9 items-center rounded-xl border px-3.5 text-sm font-medium transition-colors disabled:opacity-60"
          >
            {pending && submitIntent === "archive" ? "Archiving…" : "Archive"}
          </button>
        )}
        <button
          type="submit"
          name="intent"
          value="save"
          disabled={pending}
          onClick={() => setSubmitIntent("save")}
          className="bg-fg text-canvas inline-flex h-9 items-center rounded-xl px-4 text-sm font-semibold transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {pending && submitIntent === "save"
            ? mode === "create" || draftId
              ? "Publishing…"
              : "Saving…"
            : mode === "create" || draftId
              ? "Publish job"
              : "Save changes"}
        </button>
      </div>
    </form>
  );
}

function formatLpaShort(inr: number): string {
  const v = Number((inr / 100_000).toFixed(1).replace(/\.0$/, ""));
  return `₹${v}L`;
}

function LevelBox({
  level,
  levels,
  compact = false,
}: {
  level: ReturnType<typeof levelOf>;
  levels: readonly CmsLevelConfig[];
  compact?: boolean;
}) {
  const levelDef = findLevelConfig(levels, level.level);
  const ordered = sortedLevels(levels);
  const reasonText = level.reason.startsWith("no pay")
    ? `No pay specified — defaults to Level ${level.level}`
    : `Based on ${level.reason}`;

  if (compact) {
    return (
      <div
        className="border-line bg-canvas flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-2.5 text-sm"
        aria-live="polite"
      >
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="border-line bg-surface text-fg rounded-lg border px-2 py-0.5 text-xs font-semibold">
            Level {level.level} {levelDef.name}
          </span>
          <span className="text-subtle text-xs">
            Pass mark: {passMarkText(levelDef)} Choose how candidates take this round below
          </span>
        </div>
      </div>
    );
  }

  const salaryRules = ordered
    .map((l, i) => {
      if (l.salaryMaxInr !== null) return `L${l.level} ≤ ${formatLpaShort(l.salaryMaxInr)}`;
      const prev = i > 0 ? ordered[i - 1]?.salaryMaxInr : null;
      return prev != null ? `L${l.level} > ${formatLpaShort(prev)}` : `L${l.level}`;
    })
    .join(" ");

  const stipendRules = ordered
    .map((l, i) => {
      if (l.stipendMaxInr !== null) {
        return `L${l.level} ≤ ₹${l.stipendMaxInr.toLocaleString("en-IN")}/mo`;
      }
      const prev = i > 0 ? ordered[i - 1]?.stipendMaxInr : null;
      return prev != null ? `L${l.level} > ₹${prev.toLocaleString("en-IN")}/mo` : `L${l.level}`;
    })
    .join(" ");

  return (
    <div className="border-line bg-canvas rounded-xl border px-4 py-3.5" aria-live="polite">
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="border-line bg-surface text-fg rounded-lg border px-2.5 py-1 text-xs font-semibold">
          Level {level.level} {levelDef.name}
        </span>
        <span className="text-fg text-sm">{reasonText}</span>
      </div>

      <dl className="border-line mt-3 grid gap-2 border-t pt-2.5 text-xs sm:grid-cols-2">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <dt className="text-subtle font-medium">Full-time:</dt>
          <dd className="text-fg tabular-nums">{salaryRules}</dd>
        </div>
        <div className="flex flex-wrap items-baseline gap-x-2">
          <dt className="text-subtle font-medium">Internship:</dt>
          <dd className="text-fg tabular-nums">{stipendRules}</dd>
        </div>
      </dl>
    </div>
  );
}
