"use client";

import Link from "@/components/ui/Link";
import { useActionState, useState } from "react";
import LogoField from "@/components/admin/LogoField";
import CentrePicker from "@/components/admin/CentrePicker";
import SkillsTagInput from "@/components/admin/SkillsTagInput";
import type { Centre } from "@/lib/qualify/centres";
import type { JobFormState } from "@/app/admin/actions";
import Select from "@/components/ui/Select";
import { JOB_TYPE_LABELS, JOB_TYPES, WORK_MODE_LABELS, WORK_MODES } from "@/lib/constants";
import { jobLevel } from "@/lib/jobs/level";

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

function num(v: string, scale = 1): number | null {
  const n = Number(v);
  return v.trim() === "" || !Number.isFinite(n) ? null : Math.round(n * scale);
}

function levelOf(p: PayInputs) {
  return jobLevel({
    type: p.type,
    salaryMin: num(p.salaryMinLpa, 100_000),
    salaryMax: num(p.salaryMaxLpa, 100_000),
    stipendMin: num(p.stipendMin),
    stipendMax: num(p.stipendMax),
    ppoCtcMin: num(p.ppoCtcMinLpa, 100_000),
    ppoCtcMax: num(p.ppoCtcMaxLpa, 100_000),
  });
}

type Props = {
  mode: "create" | "edit";
  action: (prev: JobFormState, formData: FormData) => Promise<JobFormState>;
  categories: { slug: string; name: string }[];
  centres: Centre[];
  initialValues: Record<string, string>;
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="border-line bg-surface rounded-2xl border p-4 md:p-6">
      <legend className="text-subtle float-left mb-4 w-full text-sm font-semibold tracking-wide uppercase">
        {title}
      </legend>
      <div className="clear-both grid gap-x-4 gap-y-5 md:grid-cols-2">{children}</div>
    </fieldset>
  );
}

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
    <div className={wide ? "md:col-span-2" : undefined}>
      <label htmlFor={name} className="text-fg mb-1.5 block text-sm font-medium">
        {label}
      </label>
      {children}
      {hint && !error && <p className="text-subtle mt-1.5 text-xs">{hint}</p>}
      {error && (
        <p id={`${name}-error`} className="text-danger mt-1.5 text-xs font-medium">
          {error}
        </p>
      )}
    </div>
  );
}

function Checkbox({ name, label, checked }: { name: string; label: string; checked: boolean }) {
  return (
    <label className="text-fg flex min-h-11 cursor-pointer items-center gap-2.5 text-[15px] md:mt-7">
      <input name={name} type="checkbox" defaultChecked={checked} className="ui-checkbox" />
      {label}
    </label>
  );
}

export default function JobForm({ mode, action, categories, centres, initialValues }: Props) {
  const [state, formAction, pending] = useActionState(action, {});
  const [submitIntent, setSubmitIntent] = useState<"save" | "archive">("save");

  const value = (name: string) =>
    state.values ? (state.values[name] ?? "") : (initialValues[name] ?? "");
  const error = (name: string) => state.fieldErrors?.[name]?.[0];
  const a11y = (name: string) =>
    error(name) ? { "aria-invalid": true, "aria-describedby": `${name}-error` } : {};

  const initialPay = () =>
    Object.fromEntries(
      PAY_INPUTS.map((k) => [k, k === "type" ? value(k) || JOB_TYPES[0] : value(k)]),
    ) as PayInputs;
  const [pay, setPay] = useState<PayInputs>(initialPay);
  const [payKey, setPayKey] = useState(state.submittedAt);
  if (payKey !== state.submittedAt) {
    setPayKey(state.submittedAt);
    setPay(initialPay());
  }
  const level = levelOf(pay);
  const internship = pay.type === "INTERNSHIP";

  const joiningHint =
    !value("joiningTimeline") && initialValues.joiningTimelineLegacy
      ? `Previous value: "${initialValues.joiningTimelineLegacy}". Enter working days to update.`
      : undefined;

  const industryError = error("industry") ?? error("categorySlug");
  const initialIndustry =
    value("industry") ||
    categories.find((c) => c.slug === value("categorySlug"))?.name ||
    value("newCategoryName");

  return (
    <form
      key={state.submittedAt ?? 0}
      action={formAction}
      className="space-y-6"
      noValidate
      onChange={(e) => {
        const t: EventTarget = e.target;
        if (
          (t instanceof HTMLInputElement || t instanceof HTMLSelectElement) &&
          (PAY_INPUTS as readonly string[]).includes(t.name)
        ) {
          setPay((p) => ({ ...p, [t.name]: t.value }));
        }
      }}
    >
      {state.message && (
        <p
          role="alert"
          className="border-danger/30 bg-danger-soft text-danger rounded-xl border px-4 py-3 text-sm font-medium"
        >
          {state.message}
        </p>
      )}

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
        <Field label="Full description" name="description" error={error("description")} wide>
          <textarea
            id="description"
            name="description"
            rows={6}
            defaultValue={value("description")}
            className="ui-input"
            placeholder="Responsibilities, requirements, benefits"
            {...a11y("description")}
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
        <LogoField
          currentUrl={value("logoUrl") || undefined}
          companyName={value("companyName")}
          color={value("logoColor") || "#2A2E33"}
          error={error("logo")}
        />
        <Field label="Rating (0 to 5)" name="rating">
          <input
            id="rating"
            name="rating"
            type="number"
            step="0.1"
            min="0"
            max="5"
            defaultValue={value("rating")}
            className="ui-input"
            placeholder="4.2"
          />
        </Field>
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
          label="Industry"
          name="industry"
          hint="Pick a suggestion or enter a new industry."
          error={industryError}
        >
          <input
            id="industry"
            name="industry"
            list="industry-options"
            defaultValue={initialIndustry}
            required
            autoComplete="off"
            className="ui-input"
            placeholder="Tech"
            aria-invalid={Boolean(industryError) || undefined}
            aria-describedby={industryError ? "industry-error" : undefined}
          />
          <datalist id="industry-options">
            {categories.map((c) => (
              <option key={c.slug} value={c.name} />
            ))}
          </datalist>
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
          hint="Press Enter or comma to add up to 20 skills."
          error={error("skills")}
          wide
        >
          <SkillsTagInput
            id="skills"
            name="skills"
            initialValue={value("skills")}
            invalid={Boolean(error("skills"))}
            describedBy={error("skills") ? "skills-error" : undefined}
          />
        </Field>
      </Section>

      <Section title="Qualification round centres">
        <div className="md:col-span-2">
          <LevelBox level={level} />
        </div>
        <div className="md:col-span-2">
          <CentrePicker
            key={state.submittedAt ?? 0}
            centres={centres}
            initial={value("centreIds").split(",").filter(Boolean)}
            error={error("centreIds")}
          />
        </div>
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
        <Field
          label="Office days per week"
          name="officeDaysPerWeek"
          hint="Hybrid roles only."
          error={error("officeDaysPerWeek")}
        >
          <input
            id="officeDaysPerWeek"
            name="officeDaysPerWeek"
            type="number"
            min="1"
            max="7"
            defaultValue={value("officeDaysPerWeek")}
            className="ui-input"
            placeholder="3"
            {...a11y("officeDaysPerWeek")}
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
        <Field
          label="Tools you'll use"
          name="tools"
          hint="One per line."
          error={error("tools")}
          wide
        >
          <textarea
            id="tools"
            name="tools"
            rows={3}
            defaultValue={value("tools")}
            className="ui-input"
            placeholder="VS Code"
            {...a11y("tools")}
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
        <div className="md:col-span-2">
          <LevelBox level={level} />
        </div>
        <Field
          label="Package"
          name="packageText"
          hint="Optional display text, for example: 6 LPA or 4–7 LPA"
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

      <Section title="Hiring">
        <Field
          label="Hiring process"
          name="hiringProcess"
          hint="One step per line, in order."
          error={error("hiringProcess")}
          wide
        >
          <textarea
            id="hiringProcess"
            name="hiringProcess"
            rows={4}
            defaultValue={value("hiringProcess")}
            className="ui-input"
            placeholder="Qualification round on LineupX"
            {...a11y("hiringProcess")}
          />
        </Field>
        <Field
          label="What the Qualification round checks"
          name="qualificationChecks"
          hint="One per line."
          error={error("qualificationChecks")}
          wide
        >
          <textarea
            id="qualificationChecks"
            name="qualificationChecks"
            rows={3}
            defaultValue={value("qualificationChecks")}
            className="ui-input"
            placeholder="JavaScript fundamentals"
            {...a11y("qualificationChecks")}
          />
        </Field>
        <Field label="Work details" name="workDetails" error={error("workDetails")} wide>
          <textarea
            id="workDetails"
            name="workDetails"
            rows={3}
            defaultValue={value("workDetails")}
            className="ui-input"
            placeholder="Office hours, shifts, travel"
            {...a11y("workDetails")}
          />
        </Field>
        <Field label="Role details" name="roleDetails" error={error("roleDetails")} wide>
          <textarea
            id="roleDetails"
            name="roleDetails"
            rows={3}
            defaultValue={value("roleDetails")}
            className="ui-input"
            placeholder="Anything else candidates should know"
            {...a11y("roleDetails")}
          />
        </Field>
        <Field label="Posted by" name="postedByName" error={error("postedByName")}>
          <input
            id="postedByName"
            name="postedByName"
            defaultValue={value("postedByName")}
            className="ui-input"
            placeholder="Hiring team"
            {...a11y("postedByName")}
          />
        </Field>
        <Field label="Their role" name="postedByRole" error={error("postedByRole")}>
          <input
            id="postedByRole"
            name="postedByRole"
            defaultValue={value("postedByRole")}
            className="ui-input"
            placeholder="Recruiter at Brightpath Learning"
            {...a11y("postedByRole")}
          />
        </Field>
        <Field
          label="Usually replies within (days)"
          name="replyTimeDays"
          error={error("replyTimeDays")}
        >
          <input
            id="replyTimeDays"
            name="replyTimeDays"
            type="number"
            min="1"
            max="60"
            defaultValue={value("replyTimeDays")}
            className="ui-input"
            placeholder="3"
            {...a11y("replyTimeDays")}
          />
        </Field>
      </Section>

      <div className="border-line bg-canvas/95 sticky bottom-0 -mx-4 flex items-center justify-end gap-3 border-t px-4 py-4 backdrop-blur md:static md:mx-0 md:border-0 md:bg-transparent md:p-0">
        <Link
          href="/admin/jobs"
          className="border-line text-fg hover:bg-surface rounded-xl border px-5 py-3 text-[15px] font-semibold transition-colors"
        >
          Cancel
        </Link>
        <button
          type="submit"
          name="intent"
          value="archive"
          disabled={pending}
          onClick={() => setSubmitIntent("archive")}
          className="border-line bg-canvas text-fg hover:bg-line/40 rounded-xl border px-4 py-2.5 text-[15px] font-semibold transition-colors disabled:opacity-60"
        >
          {pending && submitIntent === "archive" ? "Archiving…" : "Archive"}
        </button>
        <button
          type="submit"
          name="intent"
          value="save"
          disabled={pending}
          onClick={() => setSubmitIntent("save")}
          className="bg-fg text-canvas rounded-xl px-5 py-3 text-[15px] font-semibold transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {pending && submitIntent === "save"
            ? mode === "create"
              ? "Publishing…"
              : "Saving…"
            : mode === "create"
              ? "Publish job"
              : "Save changes"}
        </button>
      </div>
    </form>
  );
}

function LevelBox({ level }: { level: ReturnType<typeof levelOf> }) {
  return (
    <div className="border-line bg-canvas flex items-start gap-3 rounded-xl border px-4 py-3">
      <span
        className="bg-accent grid h-9 min-w-9 place-items-center rounded-lg px-2 text-sm font-bold text-white"
        aria-hidden
      >
        L{level.level}
      </span>
      <p className="text-fg text-sm leading-relaxed" aria-live="polite">
        <span className="font-semibold">Level {level.level}</span>, set from the pay: {level.reason}
        .{level.level === 3 && " The round is at a PW centre, so pick at least one centre."}
        <span className="text-subtle block text-xs">
          Full time: up to ₹3.5 LPA is L1, up to ₹6 LPA is L2, above is L3. Internship: up to
          ₹10,000 a month is L1, up to ₹20,000 is L2, above is L3. With a PPO, the higher level
          wins.
        </span>
      </p>
    </div>
  );
}
