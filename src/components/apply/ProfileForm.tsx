"use client";

import { useMemo, useState, useTransition } from "react";
import {
  BadgeCheck,
  Briefcase,
  Check,
  Circle,
  GraduationCap,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { saveProfileAction } from "@/app/jobs/[id]/apply/actions";
import Combobox from "@/components/ui/Combobox";
import ResumeCard from "@/components/apply/ResumeCard";
import Dropdown from "@/components/ui/Dropdown";
import {
  ChipGroup,
  dropdownTrigger,
  FieldError,
  fieldLabel,
  inputClass,
  MonthField,
  MultiChipGroup,
  RolesField,
  SkillsField,
  yearOptions,
} from "@/components/apply/ProfileFields";
import { WORK_MODE_LABELS, WORK_MODES, type WorkModeValue } from "@/lib/constants";
import {
  addRole,
  addSkill,
  missingSentence,
  missingToSave,
  monthLabel,
  profileStrength,
  skillFit,
} from "@/lib/profile/strength";
import {
  educationSchema,
  experienceSchema,
  MAX_TARGET_ROLES,
  NOTICE_LABELS,
  NOTICE_PERIODS,
  type EducationEntry,
  type ExperienceEntry,
  type NoticePeriodValue,
  type ProfileDraft,
} from "@/lib/validators/profile";
import type { CheckField } from "@/lib/resume/check";

type Props = {
  doneHref: string;
  uploadHref: string;
  companyName: string;
  jobSkills: string[];
  roleOptions: string[];
  skillOptions: string[];
  initial: ProfileDraft;
  phone: string;
  from: "resume" | "linkedin" | "manual" | "edit";
  resumeName: string | null;
  resumeUploaded: string | null;
  hasResume: boolean;
  forApply?: boolean;
  /** Fields read from the resume with low confidence. */
  check?: CheckField[];
};

type Errors = Record<string, string>;

const CHECK_KEY: Partial<Record<keyof ProfileDraft, CheckField>> = {
  name: "name",
  githubUrl: "github",
  linkedinUrl: "linkedin",
  portfolioUrl: "portfolio",
};

/** The dates of a role as far as they are known: "Jan 2023 – Present", "Mar 2024", or none. */
function roleDates(entry: ExperienceEntry): string {
  const start = monthLabel(entry.start);
  const end = entry.current ? "Present" : monthLabel(entry.end);
  if (start && end) return start === end ? start : `${start} – ${end}`;
  return start ? `From ${start}` : end ? `Until ${end}` : "";
}

/** Shown under a field the resume reader was not sure about, until it is edited. */
function CheckNote({ show }: { show: boolean }) {
  if (!show) return null;
  return <p className="text-info mt-1.5 text-sm">Read from your resume. Check it is right.</p>;
}

const EMPTY_EXPERIENCE: ExperienceEntry = {
  title: "",
  company: "",
  start: "",
  end: "",
  current: false,
  summary: "",
};

const EMPTY_EDUCATION: EducationEntry = {
  degree: "",
  institution: "",
  startYear: null,
  endYear: null,
  grade: "",
};

const EXPERIENCE_OPTIONS = [
  { value: "", label: "Choose" },
  { value: "0", label: "Fresher" },
  ...Array.from({ length: 14 }, (_, i) => ({
    value: String(i + 1),
    label: `${i + 1} ${i === 0 ? "year" : "years"}`,
  })),
  { value: "15", label: "15+ years" },
];

function issuesOf(result: {
  success: boolean;
  error?: { issues: { path: PropertyKey[]; message: string }[] };
}): Errors {
  if (result.success || !result.error) return {};
  const out: Errors = {};
  for (const issue of result.error.issues) out[issue.path.join(".")] ??= issue.message;
  return out;
}

function lpaText(value: number | null): string {
  return value == null ? "" : String(value);
}

function parseLpa(text: string): number | null {
  const n = Number(text.replace(/[^\d.]/g, ""));
  return text.trim() === "" || !Number.isFinite(n) ? null : n;
}

export default function ProfileForm({
  doneHref,
  uploadHref,
  companyName,
  jobSkills,
  roleOptions,
  skillOptions,
  initial,
  phone,
  from,
  resumeName,
  resumeUploaded,
  hasResume,
  forApply = false,
  check = [],
}: Props) {
  const [draft, setDraft] = useState<ProfileDraft>(initial);
  const [toCheck, setToCheck] = useState<ReadonlySet<string>>(() => new Set(check));

  const [expectedText, setExpectedText] = useState(lpaText(initial.expectedCtcLpa));
  const [currentText, setCurrentText] = useState(lpaText(initial.currentCtcLpa));
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState("");
  const [pending, startTransition] = useTransition();
  const [editing, setEditing] = useState<
    | { kind: "experience"; index: number | null; entry: ExperienceEntry; errors: Errors }
    | { kind: "education"; index: number | null; entry: EducationEntry; errors: Errors }
    | null
  >(null);

  const set = <K extends keyof ProfileDraft>(key: K, value: ProfileDraft[K]) => {
    setDraft((d) => ({ ...d, [key]: value }));
    const field = CHECK_KEY[key];
    if (field && toCheck.has(field)) {
      setToCheck((s) => new Set([...s].filter((f) => f !== field)));
    }
  };

  const strength = useMemo(
    () => profileStrength(draft, hasResume, forApply),
    [draft, hasResume, forApply],
  );
  const missing = missingToSave(draft, hasResume, forApply);
  const fit = skillFit(jobSkills, draft.skills);
  const reviewing = from === "resume" || from === "linkedin";

  function save() {
    setFormError("");
    startTransition(async () => {
      const result = await saveProfileAction(draft, forApply);
      if (result.ok) {
        window.location.assign(doneHref);
        return;
      }
      setErrors(result.fieldErrors ?? {});
      setFormError(result.error);
      requestAnimationFrame(() =>
        document
          .querySelector<HTMLElement>("[aria-invalid='true'], [data-has-error]")
          ?.scrollIntoView({
            block: "center",
            behavior: "smooth",
          }),
      );
    });
  }

  function saveEntry() {
    if (!editing) return;
    if (editing.kind === "experience") {
      const result = experienceSchema.safeParse(editing.entry);
      if (!result.success) return setEditing({ ...editing, errors: issuesOf(result) });
      const list = [...draft.experiences];
      if (editing.index === null) list.unshift(result.data);
      else list[editing.index] = result.data;
      set("experiences", list);
    } else {
      const result = educationSchema.safeParse(editing.entry);
      if (!result.success) return setEditing({ ...editing, errors: issuesOf(result) });
      const list = [...draft.education];
      if (editing.index === null) list.unshift(result.data);
      else list[editing.index] = result.data;
      set("education", list);
    }
    setEditing(null);
  }

  return (
    <div className="mt-6">
      <h1 className="text-fg text-[28px] leading-tight font-bold tracking-tight">
        {reviewing
          ? "Check what we found"
          : from === "edit"
            ? "Your profile"
            : "Fill in your profile"}
      </h1>
      {/* A long file name ("Name_Company_Role_Resume_v3.pdf") wraps instead of widening the page. */}
      <p className="text-subtle mt-2 text-[16px] leading-relaxed [overflow-wrap:anywhere]">
        {reviewing
          ? `We filled in what we could read${resumeName ? ` from ${resumeName}` : ""}. Fix anything that's off, then save.`
          : "Takes about 2 minutes. Companies you apply to see this with your passport."}
      </p>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <section
          className="border-line bg-surface rounded-2xl border p-4"
          aria-labelledby="strength"
        >
          <div className="flex items-baseline justify-between">
            <h2 id="strength" className="text-fg text-[16px] font-semibold">
              Profile completion
            </h2>
            <span className="text-fg text-[20px] font-bold">{strength.percent}%</span>
          </div>
          <div className="bg-line mt-2.5 h-2 overflow-hidden rounded-full" aria-hidden>
            <div
              className="bg-accent h-full rounded-full transition-[width] duration-500"
              style={{ width: `${strength.percent}%` }}
            />
          </div>
          <ul className="mt-3.5 space-y-2">
            {strength.items.map((item) => (
              <li key={item.key} className="flex items-start gap-2.5 text-[15px]">
                {item.done ? (
                  <Check
                    size={16}
                    className="text-success mt-0.5 shrink-0"
                    strokeWidth={2.5}
                    aria-hidden
                  />
                ) : (
                  <Circle size={16} className="text-subtle mt-0.5 shrink-0" aria-hidden />
                )}
                <span>
                  <span className={item.done ? "text-fg" : "text-fg font-medium"}>
                    {item.label}
                  </span>
                  {!item.done && <span className="text-subtle block text-sm">{item.hint}</span>}
                  <span className="sr-only">{item.done ? " done" : " not done"}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>

        {fit.total > 0 && (
          <section className="border-line bg-surface rounded-2xl border p-4" aria-labelledby="fit">
            <div className="flex items-baseline justify-between">
              <h2 id="fit" className="text-fg text-[16px] font-semibold">
                Fit for this role
              </h2>
              <span className="text-fg text-[20px] font-bold">
                {fit.matched.length} of {fit.total}
              </span>
            </div>
            <p className="text-subtle mt-1 text-sm">Skills {companyName} checks</p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {jobSkills.map((skill) => {
                const on = fit.matched.includes(skill);
                return (
                  <li
                    key={skill}
                    className={`flex h-8 items-center gap-1.5 rounded-full px-3 text-sm font-medium ${
                      on ? "bg-success-soft text-success" : "bg-canvas text-subtle"
                    }`}
                  >
                    {on && <Check size={13} strokeWidth={3} aria-hidden />}
                    {skill}
                    <span className="sr-only">{on ? " (you have this)" : " (missing)"}</span>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </div>

      <Section title="Basics">
        <div className="space-y-5">
          <div>
            <label htmlFor="pf-name" className={fieldLabel}>
              Full name
            </label>
            <input
              id="pf-name"
              className={inputClass}
              value={draft.name}
              onChange={(e) => set("name", e.target.value)}
              autoComplete="name"
              maxLength={80}
              aria-invalid={errors.name ? true : undefined}
            />
            <FieldError message={errors.name} />
            <CheckNote show={!errors.name && toCheck.has("name")} />
          </div>
          <div>
            <label htmlFor="pf-email" className={fieldLabel}>
              Email
            </label>
            <input
              id="pf-email"
              type="email"
              inputMode="email"
              className={inputClass}
              value={draft.email}
              onChange={(e) => set("email", e.target.value)}
              autoComplete="email"
              maxLength={120}
              aria-invalid={errors.email ? true : undefined}
            />
            <FieldError message={errors.email} />
          </div>
          {phone && (
            <div>
              <span className={fieldLabel}>Mobile</span>
              <div className="border-line bg-canvas mt-2 flex h-12 items-center justify-between rounded-xl border px-4">
                <span className="text-fg text-[16px]">{phone}</span>
                <span className="text-success flex items-center gap-1 text-sm font-medium">
                  <BadgeCheck size={15} aria-hidden />
                  Verified
                </span>
              </div>
            </div>
          )}
          <div>
            <label htmlFor="pf-city" className={fieldLabel}>
              Current city
            </label>
            <input
              id="pf-city"
              className={inputClass}
              value={draft.city}
              onChange={(e) => set("city", e.target.value)}
              placeholder="e.g. Pune"
              autoComplete="address-level2"
              maxLength={60}
              aria-invalid={errors.city ? true : undefined}
            />
            <FieldError message={errors.city} />
          </div>
          <div data-has-error={errors.targetRoles ? "" : undefined}>
            <label htmlFor="pf-target-role" className={fieldLabel}>
              Target roles{" "}
              <span className="text-subtle font-normal">(optional, up to {MAX_TARGET_ROLES})</span>
            </label>
            <RolesField
              id="pf-target-role"
              roles={draft.targetRoles}
              onAdd={(role) =>
                setDraft((d) => ({ ...d, targetRoles: addRole(d.targetRoles, role) }))
              }
              onRemove={(role) =>
                setDraft((d) => ({ ...d, targetRoles: d.targetRoles.filter((r) => r !== role) }))
              }
              options={roleOptions}
              max={MAX_TARGET_ROLES}
              error={errors.targetRoles ?? errors["targetRoles.0"]}
            />
          </div>
        </div>
      </Section>

      <Section
        title="Experience"
        action={
          editing?.kind !== "experience" && (
            <AddButton
              label="Add a role"
              onClick={() =>
                setEditing({ kind: "experience", index: null, entry: EMPTY_EXPERIENCE, errors: {} })
              }
            />
          )
        }
      >
        {editing?.kind === "experience" && (
          <ExperienceEditor
            entry={editing.entry}
            errors={editing.errors}
            isNew={editing.index === null}
            onChange={(entry) => setEditing({ ...editing, entry })}
            onSave={saveEntry}
            onCancel={() => setEditing(null)}
            roleOptions={roleOptions}
          />
        )}
        {draft.experiences.length === 0 && editing?.kind !== "experience" && (
          <div data-has-error={errors.totalExpYears ? "" : undefined}>
            <p className="text-subtle text-[15px]">
              No roles yet. Add internships and freelance work too.
            </p>
            <label className="border-line bg-surface text-fg mt-3 flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-[15px]">
              <input
                type="checkbox"
                className="ui-checkbox"
                checked={draft.totalExpYears === 0}
                onChange={(e) => set("totalExpYears", e.target.checked ? 0 : null)}
              />
              I&apos;m a fresher, no work experience yet
            </label>
            <FieldError message={errors.totalExpYears} />
          </div>
        )}
        <ul className="space-y-3">
          {draft.experiences.map((entry, index) =>
            editing?.kind === "experience" && editing.index === index ? null : (
              <EntryRow
                key={`${entry.title}-${entry.company}-${index}`}
                icon={Briefcase}
                title={entry.title || entry.company}
                subtitle={entry.title ? entry.company : ""}
                meta={roleDates(entry)}
                needsCheck={Object.keys(errors).some((k) => k.startsWith(`experiences.${index}.`))}
                onEdit={() => setEditing({ kind: "experience", index, entry, errors: {} })}
                onDelete={() =>
                  set(
                    "experiences",
                    draft.experiences.filter((_, i) => i !== index),
                  )
                }
              />
            ),
          )}
        </ul>
      </Section>

      <Section
        title="Education"
        action={
          editing?.kind !== "education" && (
            <AddButton
              label="Add education"
              onClick={() =>
                setEditing({ kind: "education", index: null, entry: EMPTY_EDUCATION, errors: {} })
              }
            />
          )
        }
      >
        {editing?.kind === "education" && (
          <EducationEditor
            entry={editing.entry}
            errors={editing.errors}
            isNew={editing.index === null}
            onChange={(entry) => setEditing({ ...editing, entry })}
            onSave={saveEntry}
            onCancel={() => setEditing(null)}
          />
        )}
        {draft.education.length === 0 && editing?.kind !== "education" && (
          <p className="text-subtle text-[15px]">
            Add your degree, or the course you&apos;re in now.
          </p>
        )}
        <ul className="space-y-3">
          {draft.education.map((entry, index) =>
            editing?.kind === "education" && editing.index === index ? null : (
              <EntryRow
                key={`${entry.degree}-${index}`}
                icon={GraduationCap}
                title={entry.degree || entry.institution}
                subtitle={entry.degree ? entry.institution : ""}
                meta={[
                  entry.startYear && entry.endYear
                    ? `${entry.startYear} – ${entry.endYear}`
                    : entry.startYear
                      ? `${entry.startYear} – Present`
                      : (entry.endYear ?? ""),
                  entry.grade,
                ]
                  .filter(Boolean)
                  .join(" · ")}
                needsCheck={Object.keys(errors).some((k) => k.startsWith(`education.${index}.`))}
                onEdit={() => setEditing({ kind: "education", index, entry, errors: {} })}
                onDelete={() =>
                  set(
                    "education",
                    draft.education.filter((_, i) => i !== index),
                  )
                }
              />
            ),
          )}
        </ul>
      </Section>

      <Section title="Skills">
        <div data-has-error={errors.skills ? "" : undefined}>
          <SkillsField
            skills={draft.skills}
            onAdd={(skill) => setDraft((d) => ({ ...d, skills: addSkill(d.skills, skill) }))}
            onRemove={(skill) =>
              set(
                "skills",
                draft.skills.filter((s) => s !== skill),
              )
            }
            options={skillOptions}
            suggestions={fit.missing}
            suggestionsLabel={`${companyName} also checks`}
            error={errors.skills}
          />
        </div>
      </Section>

      {forApply && (
        <>
          <Section title="For this application">
            <div className="space-y-5">
              <div>
                <span className={fieldLabel}>Total experience</span>
                <Dropdown
                  label="Total experience"
                  value={draft.totalExpYears == null ? "" : String(draft.totalExpYears)}
                  onChange={(v) => set("totalExpYears", v === "" ? null : Number(v))}
                  options={EXPERIENCE_OPTIONS}
                  triggerClassName={`${dropdownTrigger} ${draft.totalExpYears == null ? "text-subtle" : ""}`}
                  menuClassName="w-full"
                />
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <div data-has-error={errors.expectedCtcLpa ? "" : undefined}>
                  <label htmlFor="pf-expected" className={fieldLabel}>
                    Expected CTC
                  </label>
                  <LpaInput
                    id="pf-expected"
                    value={expectedText}
                    onChange={(text) => {
                      setExpectedText(text);
                      set("expectedCtcLpa", parseLpa(text));
                    }}
                    invalid={Boolean(errors.expectedCtcLpa)}
                  />
                  <FieldError message={errors.expectedCtcLpa} />
                </div>
                <div>
                  <label htmlFor="pf-current" className={fieldLabel}>
                    Current CTC <span className="text-subtle font-normal">(optional)</span>
                  </label>
                  <LpaInput
                    id="pf-current"
                    value={currentText}
                    onChange={(text) => {
                      setCurrentText(text);
                      set("currentCtcLpa", parseLpa(text));
                    }}
                    invalid={Boolean(errors.currentCtcLpa)}
                  />
                  <FieldError message={errors.currentCtcLpa} />
                </div>
              </div>
              <div data-has-error={errors.noticePeriod ? "" : undefined}>
                <ChipGroup<NoticePeriodValue>
                  label="Notice period"
                  options={NOTICE_PERIODS.map((value) => ({ value, label: NOTICE_LABELS[value] }))}
                  value={draft.noticePeriod ? [draft.noticePeriod] : []}
                  onChange={([value]) => set("noticePeriod", value ?? null)}
                  error={errors.noticePeriod}
                />
              </div>
              <MultiChipGroup<WorkModeValue>
                label="Work mode"
                hint="Pick all that work for you"
                options={WORK_MODES.map((value) => ({ value, label: WORK_MODE_LABELS[value] }))}
                value={draft.workModes}
                onChange={(value) => set("workModes", value)}
              />
            </div>
          </Section>
        </>
      )}

      <Section title="Links">
        <div className="space-y-4">
          <div>
            <label htmlFor="pf-github" className={fieldLabel}>
              GitHub <span className="text-subtle font-normal">(optional)</span>
            </label>
            <input
              id="pf-github"
              type="url"
              inputMode="url"
              className={inputClass}
              value={draft.githubUrl}
              onChange={(e) => set("githubUrl", e.target.value)}
              placeholder="https://github.com/username"
              maxLength={200}
              aria-invalid={errors.githubUrl ? true : undefined}
            />
            <FieldError message={errors.githubUrl} />
            <CheckNote show={!errors.githubUrl && toCheck.has("github")} />
          </div>
          <div>
            <label htmlFor="pf-linkedin" className={fieldLabel}>
              LinkedIn <span className="text-subtle font-normal">(optional)</span>
            </label>
            <input
              id="pf-linkedin"
              type="url"
              inputMode="url"
              className={inputClass}
              value={draft.linkedinUrl}
              onChange={(e) => set("linkedinUrl", e.target.value)}
              placeholder="https://www.linkedin.com/in/username"
              maxLength={200}
              aria-invalid={errors.linkedinUrl ? true : undefined}
            />
            <FieldError message={errors.linkedinUrl} />
            <CheckNote show={!errors.linkedinUrl && toCheck.has("linkedin")} />
          </div>
          <div>
            <label htmlFor="pf-link" className={fieldLabel}>
              Portfolio or website <span className="text-subtle font-normal">(optional)</span>
            </label>
            <input
              id="pf-link"
              type="url"
              inputMode="url"
              className={inputClass}
              value={draft.portfolioUrl}
              onChange={(e) => set("portfolioUrl", e.target.value)}
              placeholder="https://yoursite.dev"
              maxLength={200}
              aria-invalid={errors.portfolioUrl ? true : undefined}
            />
            <FieldError message={errors.portfolioUrl} />
            <CheckNote show={!errors.portfolioUrl && toCheck.has("portfolio")} />
          </div>
        </div>
      </Section>

      <ResumeCard
        hasResume={hasResume}
        name={resumeName}
        uploaded={resumeUploaded}
        uploadHref={uploadHref}
        onReplaced={(nextDraft, nextCheck) => {
          setDraft(nextDraft);
          setToCheck(new Set(nextCheck));
          setEditing(null);
          setErrors({});
          setFormError("");
        }}
      />

      {formError && (
        <p role="alert" className="text-danger mt-5 text-[15px]">
          {formError}
        </p>
      )}

      <div className="border-line bg-surface/95 fixed inset-x-0 bottom-0 z-40 border-t pb-[env(safe-area-inset-bottom)] backdrop-blur lg:static lg:mt-8 lg:rounded-2xl lg:border lg:pb-0">
        <div className="mx-auto flex max-w-2xl items-center gap-3 px-4 py-3 lg:max-w-none lg:px-5 lg:py-4">
          <p className="text-subtle min-w-0 flex-1 text-sm leading-snug" aria-live="polite">
            {missing.length > 0 ? (
              missingSentence(missing)
            ) : (
              <span className="text-fg font-medium">Profile {strength.percent}% complete</span>
            )}
          </p>
          <button
            type="button"
            onClick={save}
            disabled={pending || missing.length > 0 || editing !== null}
            className="bg-fg text-canvas h-12 shrink-0 rounded-2xl px-6 text-[16px] font-semibold transition-opacity disabled:opacity-40"
          >
            {pending ? "Saving…" : "Save profile"}
          </button>
        </div>
      </div>
    </div>
  );
}

function Section({
  title,
  action,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-8">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-fg text-[19px] font-bold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function AddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="text-accent flex items-center gap-1 text-[15px] font-semibold"
    >
      <Plus size={16} aria-hidden />
      {label}
    </button>
  );
}

function LpaInput({
  id,
  value,
  onChange,
  invalid,
}: {
  id: string;
  value: string;
  onChange: (text: string) => void;
  invalid: boolean;
}) {
  return (
    <div className="relative">
      <span className="text-subtle pointer-events-none absolute top-1/2 left-4 mt-1 -translate-y-1/2 text-[16px]">
        ₹
      </span>
      <input
        id={id}
        inputMode="decimal"
        className={`${inputClass} pr-14 pl-8`}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/[^\d.]/g, "").slice(0, 6))}
        placeholder="6.5"
        aria-invalid={invalid ? true : undefined}
      />
      <span className="text-subtle pointer-events-none absolute top-1/2 right-4 mt-1 -translate-y-1/2 text-[15px]">
        LPA
      </span>
    </div>
  );
}

function EntryRow({
  icon: Icon,
  title,
  subtitle,
  meta,
  needsCheck,
  onEdit,
  onDelete,
}: {
  icon: typeof Briefcase;
  title: string;
  subtitle: string;
  meta: string;
  needsCheck: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <li
      className={`bg-surface flex items-start gap-3 rounded-2xl border p-4 ${
        needsCheck ? "border-accent" : "border-line"
      }`}
      data-has-error={needsCheck ? "" : undefined}
    >
      <span className="bg-canvas text-fg grid h-10 w-10 shrink-0 place-items-center rounded-xl">
        <Icon size={18} aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="text-fg block text-[16px] font-semibold">{title}</span>
        {subtitle && <span className="text-subtle block text-[15px]">{subtitle}</span>}
        {meta && <span className="text-subtle block text-sm">{meta}</span>}
        {needsCheck && (
          <span className="text-accent mt-1 block text-sm font-semibold">Needs a check</span>
        )}
      </span>
      <span className="flex shrink-0 gap-1">
        <button
          type="button"
          onClick={onEdit}
          aria-label={`Edit ${title}`}
          className="text-subtle hover:bg-canvas hover:text-fg grid h-9 w-9 place-items-center rounded-lg"
        >
          <Pencil size={16} aria-hidden />
        </button>
        <button
          type="button"
          onClick={onDelete}
          aria-label={`Delete ${title}`}
          className="text-subtle hover:bg-danger-soft hover:text-danger grid h-9 w-9 place-items-center rounded-lg"
        >
          <Trash2 size={16} aria-hidden />
        </button>
      </span>
    </li>
  );
}

function EditorShell({
  title,
  onSave,
  onCancel,
  children,
}: {
  title: string;
  onSave: () => void;
  onCancel: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="border-fg bg-surface mb-3 space-y-5 rounded-2xl border-[1.5px] p-4">
      <p className="text-fg text-[16px] font-semibold">{title}</p>
      {children}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="border-line text-fg hover:bg-canvas h-11 rounded-xl border px-4 text-[15px] font-semibold"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onSave}
          className="bg-fg text-canvas h-11 flex-1 rounded-xl text-[15px] font-semibold"
        >
          Done
        </button>
      </div>
    </div>
  );
}

function ExperienceEditor({
  entry,
  errors,
  isNew,
  onChange,
  onSave,
  onCancel,
  roleOptions,
}: {
  entry: ExperienceEntry;
  errors: Errors;
  isNew: boolean;
  onChange: (entry: ExperienceEntry) => void;
  onSave: () => void;
  onCancel: () => void;
  roleOptions: string[];
}) {
  const set = <K extends keyof ExperienceEntry>(key: K, value: ExperienceEntry[K]) =>
    onChange({ ...entry, [key]: value });
  return (
    <EditorShell title={isNew ? "Add a role" : "Edit role"} onSave={onSave} onCancel={onCancel}>
      <div>
        <label htmlFor="ex-title" className={fieldLabel}>
          Role title
        </label>
        <div className="mt-2">
          <Combobox
            id="ex-title"
            value={entry.title}
            onChange={(v) => set("title", v)}
            options={roleOptions}
            placeholder="e.g. Frontend intern"
            maxLength={80}
            invalid={Boolean(errors.title)}
            autoFocus
          />
        </div>
        <FieldError message={errors.title} />
      </div>
      <div>
        <label htmlFor="ex-company" className={fieldLabel}>
          Company
        </label>
        <input
          id="ex-company"
          className={inputClass}
          value={entry.company}
          onChange={(e) => set("company", e.target.value)}
          maxLength={80}
          aria-invalid={errors.company ? true : undefined}
        />
        <FieldError message={errors.company} />
      </div>
      <MonthField
        label="Started"
        value={entry.start}
        onChange={(v) => set("start", v)}
        error={errors.start}
      />
      <label className="flex items-center gap-3">
        <input
          type="checkbox"
          className="ui-checkbox"
          checked={entry.current}
          onChange={(e) =>
            onChange({
              ...entry,
              current: e.target.checked,
              end: e.target.checked ? "" : entry.end,
            })
          }
        />
        <span className="text-fg text-[15px]">I work here now</span>
      </label>
      {!entry.current && (
        <MonthField
          label="Ended"
          value={entry.end}
          onChange={(v) => set("end", v)}
          error={errors.end}
        />
      )}
      <div>
        <label htmlFor="ex-summary" className={fieldLabel}>
          What you did <span className="text-subtle font-normal">(optional)</span>
        </label>
        <textarea
          id="ex-summary"
          className="ui-input mt-2 min-h-24 py-3 text-[16px]"
          value={entry.summary}
          onChange={(e) => set("summary", e.target.value)}
          maxLength={400}
          placeholder="One or two lines on what you built or owned"
        />
      </div>
    </EditorShell>
  );
}

function EducationEditor({
  entry,
  errors,
  isNew,
  onChange,
  onSave,
  onCancel,
}: {
  entry: EducationEntry;
  errors: Errors;
  isNew: boolean;
  onChange: (entry: EducationEntry) => void;
  onSave: () => void;
  onCancel: () => void;
}) {
  const set = <K extends keyof EducationEntry>(key: K, value: EducationEntry[K]) =>
    onChange({ ...entry, [key]: value });
  const now = new Date().getFullYear();
  const years = [{ value: "", label: "Year" }, ...yearOptions(now - 40, now + 6)];
  return (
    <EditorShell
      title={isNew ? "Add education" : "Edit education"}
      onSave={onSave}
      onCancel={onCancel}
    >
      <div>
        <label htmlFor="ed-degree" className={fieldLabel}>
          Degree or course
        </label>
        <input
          id="ed-degree"
          className={inputClass}
          value={entry.degree}
          onChange={(e) => set("degree", e.target.value)}
          placeholder="e.g. B.Tech in Computer Science"
          maxLength={120}
          aria-invalid={errors.degree ? true : undefined}
          autoFocus
        />
        <FieldError message={errors.degree} />
      </div>
      <div>
        <label htmlFor="ed-inst" className={fieldLabel}>
          College or school
        </label>
        <input
          id="ed-inst"
          className={inputClass}
          value={entry.institution}
          onChange={(e) => set("institution", e.target.value)}
          maxLength={120}
          aria-invalid={errors.institution ? true : undefined}
        />
        <FieldError message={errors.institution} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <span className={fieldLabel}>Started</span>
          <Dropdown
            label="Start year"
            value={entry.startYear ? String(entry.startYear) : ""}
            onChange={(v) => set("startYear", v ? Number(v) : null)}
            options={years}
            triggerClassName={`${dropdownTrigger} ${entry.startYear ? "" : "text-subtle"}`}
            menuClassName="w-full"
          />
        </div>
        <div>
          <span className={fieldLabel}>Finished</span>
          <Dropdown
            label="End year"
            value={entry.endYear ? String(entry.endYear) : ""}
            onChange={(v) => set("endYear", v ? Number(v) : null)}
            options={years}
            triggerClassName={`${dropdownTrigger} ${entry.endYear ? "" : "text-subtle"}`}
            menuClassName="w-full"
          />
        </div>
      </div>
      <div>
        <label htmlFor="ed-grade" className={fieldLabel}>
          Grade <span className="text-subtle font-normal">(optional)</span>
        </label>
        <input
          id="ed-grade"
          className={inputClass}
          value={entry.grade}
          onChange={(e) => set("grade", e.target.value)}
          placeholder="8.4 CGPA or 82%"
          maxLength={20}
        />
      </div>
    </EditorShell>
  );
}
