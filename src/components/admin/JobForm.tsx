"use client";

import Link from "next/link";
import { useActionState } from "react";
import type { JobFormState } from "@/app/admin/actions";
import { JOB_TYPE_LABELS, JOB_TYPES, WORK_MODE_LABELS, WORK_MODES } from "@/lib/constants";

type Props = {
  mode: "create" | "edit";
  action: (prev: JobFormState, formData: FormData) => Promise<JobFormState>;
  categories: { slug: string; name: string }[];
  initialValues: Record<string, string>;
};

const inputClass =
  "w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-[15px] text-fg placeholder:text-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-accent aria-[invalid=true]:border-red-500";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="border-line bg-surface rounded-2xl border p-4 md:p-6">
      <legend className="text-subtle px-1 text-sm font-semibold tracking-wide uppercase">
        {title}
      </legend>
      <div className="mt-2 grid gap-4 md:grid-cols-2">{children}</div>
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
      {hint && !error && <p className="text-subtle mt-1 text-xs">{hint}</p>}
      {error && (
        <p id={`${name}-error`} className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}

export default function JobForm({ mode, action, categories, initialValues }: Props) {
  const [state, formAction, pending] = useActionState(action, {});

  const value = (name: string) =>
    state.values ? (state.values[name] ?? "") : (initialValues[name] ?? "");
  const error = (name: string) => state.fieldErrors?.[name]?.[0];
  const a11y = (name: string) =>
    error(name) ? { "aria-invalid": true, "aria-describedby": `${name}-error` } : {};

  return (
    <form key={state.submittedAt ?? 0} action={formAction} className="space-y-6" noValidate>
      {state.message && (
        <p
          role="alert"
          className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300"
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
            className={inputClass}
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
            className={inputClass}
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
            className={inputClass}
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
            className={inputClass}
            placeholder="Northstar Labs"
            {...a11y("company")}
          />
        </Field>
        <Field label="Logo colour" name="logoColor">
          <input
            id="logoColor"
            name="logoColor"
            type="color"
            defaultValue={value("logoColor") || "#2A2E33"}
            className="border-line bg-surface h-11 w-20 cursor-pointer rounded-xl border p-1"
          />
        </Field>
        <Field label="Rating (0 to 5)" name="rating">
          <input
            id="rating"
            name="rating"
            type="number"
            step="0.1"
            min="0"
            max="5"
            defaultValue={value("rating")}
            className={inputClass}
          />
        </Field>
        <div className="flex items-end">
          <label className="text-fg flex items-center gap-2 text-[15px]">
            <input
              name="verified"
              type="checkbox"
              defaultChecked={value("verified") === "on"}
              className="h-4 w-4 accent-[var(--accent)]"
            />
            Verified employer
          </label>
        </div>
      </Section>

      <Section title="Role">
        <Field label="Category" name="categorySlug" error={error("categorySlug")}>
          <select
            id="categorySlug"
            name="categorySlug"
            defaultValue={value("categorySlug")}
            required
            className={inputClass}
            {...a11y("categorySlug")}
          >
            <option value="">Select a category</option>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Job type" name="type" error={error("type")}>
          <select
            id="type"
            name="type"
            defaultValue={value("type")}
            className={inputClass}
            {...a11y("type")}
          >
            {JOB_TYPES.map((t) => (
              <option key={t} value={t}>
                {JOB_TYPE_LABELS[t]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Work mode" name="workMode" error={error("workMode")}>
          <select
            id="workMode"
            name="workMode"
            defaultValue={value("workMode")}
            className={inputClass}
            {...a11y("workMode")}
          >
            {WORK_MODES.map((m) => (
              <option key={m} value={m}>
                {WORK_MODE_LABELS[m]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="City" name="city" hint='Use "Remote" for remote jobs.' error={error("city")}>
          <input
            id="city"
            name="city"
            defaultValue={value("city")}
            required
            className={inputClass}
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
            className={inputClass}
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
            className={inputClass}
            {...a11y("expMax")}
          />
        </Field>
        <Field
          label="Level"
          name="level"
          hint="Level 1 up to ₹3.5 LPA, Level 2 up to ₹6 LPA, Level 3 above."
          error={error("level")}
        >
          <select
            id="level"
            name="level"
            defaultValue={value("level") || "1"}
            className={inputClass}
            {...a11y("level")}
          >
            <option value="1">Level 1</option>
            <option value="2">Level 2</option>
            <option value="3">Level 3</option>
          </select>
        </Field>
        <div className="flex items-end">
          <label className="text-fg flex items-center gap-2 text-[15px]">
            <input
              name="fresher"
              type="checkbox"
              defaultChecked={value("fresher") === "on"}
              className="h-4 w-4 accent-[var(--accent)]"
            />
            Open to freshers
          </label>
        </div>
        <Field
          label="Skills"
          name="skills"
          hint="Comma separated, for example: React, TypeScript, REST APIs"
          error={error("skills")}
          wide
        >
          <input
            id="skills"
            name="skills"
            defaultValue={value("skills")}
            className={inputClass}
            {...a11y("skills")}
          />
        </Field>
      </Section>

      <Section title="Pay">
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
            className={inputClass}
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
            className={inputClass}
            {...a11y("salaryMax")}
          />
        </Field>
        <Field
          label="Min stipend (₹ per month)"
          name="stipendMin"
          hint="Internships only"
          error={error("stipendMin")}
        >
          <input
            id="stipendMin"
            name="stipendMin"
            type="number"
            step="500"
            min="0"
            defaultValue={value("stipendMin")}
            className={inputClass}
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
            className={inputClass}
            {...a11y("stipendMax")}
          />
        </Field>
      </Section>

      <Section title="Applications">
        <Field label="Who can see it" name="audience" error={error("audience")}>
          <select
            id="audience"
            name="audience"
            defaultValue={value("audience") || "PUBLIC"}
            className={inputClass}
          >
            <option value="PUBLIC">Everyone (public)</option>
            <option value="INTERNAL">PW students only</option>
          </select>
        </Field>
        <Field label="How people apply" name="applicationMode" error={error("applicationMode")}>
          <select
            id="applicationMode"
            name="applicationMode"
            defaultValue={value("applicationMode") || "IN_PORTAL"}
            className={inputClass}
          >
            <option value="IN_PORTAL">On Job Space</option>
            <option value="EXTERNAL">On the company&apos;s site</option>
          </select>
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
            className={inputClass}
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
            className={inputClass}
            {...a11y("deadline")}
          />
        </Field>
        {mode === "edit" && (
          <Field label="Status" name="status" error={error("status")}>
            <select id="status" name="status" defaultValue={value("status")} className={inputClass}>
              <option value="PUBLISHED">Published</option>
              <option value="CLOSED">Closed</option>
            </select>
          </Field>
        )}
      </Section>

      <div className="border-line bg-canvas/95 sticky bottom-0 -mx-4 flex items-center justify-end gap-3 border-t px-4 py-4 backdrop-blur md:static md:mx-0 md:border-0 md:bg-transparent md:p-0">
        <Link
          href="/admin/jobs"
          className="border-line text-fg rounded-xl border px-5 py-3 text-[15px] font-semibold"
        >
          Cancel
        </Link>
        <button
          type="submit"
          disabled={pending}
          className="bg-fg text-canvas rounded-xl px-5 py-3 text-[15px] font-semibold transition-opacity disabled:opacity-60"
        >
          {pending ? "Saving…" : mode === "create" ? "Publish job" : "Save changes"}
        </button>
      </div>
    </form>
  );
}
