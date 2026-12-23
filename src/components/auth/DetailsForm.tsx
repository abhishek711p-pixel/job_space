"use client";

import { useState, useTransition } from "react";
import { BadgeCheck, Briefcase, Coffee, GraduationCap } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { saveDetailsAction } from "@/app/signin/actions";
import OtpInput from "@/components/auth/OtpInput";
import { sendEmailCodeAction, verifyEmailCodeAction } from "@/app/profile/coding/actions";
import { OTP_LENGTH } from "@/lib/constants";
import Dropdown from "@/components/ui/Dropdown";
import {
  CAREER_STAGE_LABELS,
  CAREER_STAGES,
  gradYearOptions,
  type AccountDetails,
  type CareerStageValue,
} from "@/lib/validators/account";

const STAGE_ICONS: Record<CareerStageValue, LucideIcon> = {
  STUDENT: GraduationCap,
  WORKING: Briefcase,
  BETWEEN_JOBS: Coffee,
};

type Props = {
  initial?: Partial<AccountDetails>;
  verifiedEmail?: string | null;
  submitLabel: string;
  onSaved: () => void;
  onCancel?: () => void;
};

type FieldErrors = Partial<Record<keyof AccountDetails, string>>;

export default function DetailsForm({ initial, verifiedEmail, submitLabel, onSaved, onCancel }: Props) {
  const [name, setName] = useState(initial?.name ?? "");
  const [email, setEmail] = useState(initial?.email ?? "");
  const [confirmedEmail, setConfirmedEmail] = useState(verifiedEmail ?? "");
  const [sentEmail, setSentEmail] = useState("");
  const [emailCode, setEmailCode] = useState("");
  const [devCode, setDevCode] = useState<string | null>(null);
  const [emailError, setEmailError] = useState("");
  const normalizedEmail = email.trim().toLowerCase();
  const emailVerified = Boolean(confirmedEmail && normalizedEmail === confirmedEmail);

  const [stage, setStage] = useState<CareerStageValue | "">(initial?.careerStage ?? "");
  const [whatsapp, setWhatsapp] = useState(initial?.whatsappOptIn ?? false);
  const [college, setCollege] = useState(initial?.college ?? "");
  const [gradYear, setGradYear] = useState(initial?.gradYear ? String(initial.gradYear) : "");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [pending, startTransition] = useTransition();

  function sendEmailCode() {
    setEmailError("");
    startTransition(async () => {
      const result = await sendEmailCodeAction(normalizedEmail);
      if (!result.ok) return setEmailError(result.error);
      setSentEmail(normalizedEmail);
      setDevCode(result.devCode ?? null);
      setEmailCode("");
    });
  }

  function confirmEmailCode(code: string) {
    if (!sentEmail || code.length !== OTP_LENGTH) return;
    setEmailError("");
    startTransition(async () => {
      const result = await verifyEmailCodeAction(sentEmail, code);
      if (!result.ok) {
        setEmailError(result.error);
        setEmailCode("");
        return;
      }
      setConfirmedEmail(sentEmail);
      setSentEmail("");
      setEmailCode("");
      setErrors((current) => ({ ...current, email: undefined }));
    });
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    startTransition(async () => {
      const result = await saveDetailsAction({
        name,
        email,
        careerStage: stage as CareerStageValue,
        whatsappOptIn: whatsapp,
        ...(stage === "STUDENT"
          ? { college, gradYear: gradYear ? Number(gradYear) : undefined }
          : {}),
      });
      if (result.ok) {
        setErrors({});
        onSaved();
      } else {
        setErrors(result.fieldErrors ?? {});
        setFormError(result.error);
      }
    });
  }

  const label = "text-fg block text-[15px] font-semibold";

  return (
    <form onSubmit={submit} noValidate className="space-y-6">
      <div>
        <label htmlFor="details-name" className={label}>
          Full name
        </label>
        <input
          id="details-name"
          className="ui-input mt-2 h-13 text-[16px]"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="As on your ID"
          autoComplete="name"
          maxLength={80}
          aria-invalid={errors.name ? true : undefined}
          aria-describedby={errors.name ? "details-name-error" : undefined}
        />
        {errors.name && (
          <p id="details-name-error" className="text-danger mt-1.5 text-sm">
            {errors.name}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="details-email" className={label}>
          Email (optional)
        </label>
        <input
          id="details-email"
          type="email"
          className="ui-input mt-2 h-13 text-[16px]"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setEmailError("");
            setSentEmail("");
            setDevCode(null);
            setEmailCode("");
          }}
          disabled={pending}
          placeholder="you@domain.com"
          autoComplete="email"
          inputMode="email"
          maxLength={120}
          aria-invalid={errors.email || emailError ? true : undefined}
          aria-describedby="details-email-hint"
        />
        <p
          id="details-email-hint"
          className={`mt-1.5 text-sm ${errors.email || emailError ? "text-danger" : "text-subtle"}`}
        >
          {emailError || errors.email || "Leave blank to continue without email."}
        </p>
        {emailVerified ? (
          <p className="text-success mt-2 flex items-center gap-1.5 text-sm font-medium"><BadgeCheck size={16} aria-hidden /> Email verified</p>
        ) : sentEmail === normalizedEmail && sentEmail ? (
          <div className="mt-3 space-y-2">
            <p className="text-subtle text-sm">{devCode ? "Use the development verification code below." : `Enter the code sent to ${sentEmail}.`}</p>
            {devCode && (
              <p className="text-subtle text-sm">Dev code: <button type="button" disabled={pending} onClick={() => { setEmailCode(devCode); confirmEmailCode(devCode); }} className="text-fg font-semibold tracking-wider underline">{devCode}</button></p>
            )}
            <OtpInput length={OTP_LENGTH} value={emailCode} onChange={setEmailCode} onComplete={confirmEmailCode} disabled={pending} invalid={Boolean(emailError)} />
            <button type="button" onClick={sendEmailCode} disabled={pending} className="text-accent text-sm font-semibold">Resend code</button>
          </div>
        ) : (
          <button type="button" onClick={sendEmailCode} disabled={pending || !normalizedEmail} className="text-accent mt-2 text-sm font-semibold disabled:opacity-50">Send verification code</button>
        )}
      </div>

      <fieldset>
        <legend className={label}>Where are you right now?</legend>
        <div className="mt-3 space-y-3">
          {CAREER_STAGES.map((value) => {
            const Icon = STAGE_ICONS[value];
            const on = stage === value;
            return (
              <label
                key={value}
                className={`bg-surface has-[:focus-visible]:ring-accent-soft flex cursor-pointer items-center gap-4 rounded-2xl border p-4 transition-colors has-[:focus-visible]:ring-[3px] ${
                  on ? "border-fg border-[1.5px]" : "border-line hover:bg-canvas"
                }`}
              >
                <input
                  type="radio"
                  name="careerStage"
                  value={value}
                  checked={on}
                  onChange={() => setStage(value)}
                  className="sr-only"
                />
                <span
                  className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${
                    on ? "bg-accent text-white" : "bg-canvas text-fg"
                  }`}
                >
                  <Icon size={20} aria-hidden />
                </span>
                <span>
                  <span className="text-fg block text-[16px] font-semibold">
                    {CAREER_STAGE_LABELS[value].title}
                  </span>
                  <span className="text-subtle block text-[15px]">
                    {CAREER_STAGE_LABELS[value].detail}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
        {errors.careerStage && <p className="text-danger mt-1.5 text-sm">{errors.careerStage}</p>}
      </fieldset>

      {stage === "STUDENT" && (
        <div className="border-line bg-surface space-y-5 rounded-2xl border p-4">
          <div>
            <label htmlFor="details-college" className={label}>
              College
            </label>
            <input
              id="details-college"
              className="ui-input mt-2 h-13 text-[16px]"
              value={college}
              onChange={(e) => setCollege(e.target.value)}
              placeholder="e.g. IIIT Delhi"
              autoComplete="organization"
              maxLength={120}
              aria-invalid={errors.college ? true : undefined}
              aria-describedby={errors.college ? "details-college-error" : undefined}
            />
            {errors.college && (
              <p id="details-college-error" className="text-danger mt-1.5 text-sm">
                {errors.college}
              </p>
            )}
          </div>
          <div>
            <span id="details-grad-label" className={label}>
              Graduation year
            </span>
            <Dropdown
              label="Graduation year"
              value={gradYear}
              onChange={setGradYear}
              options={[
                { value: "", label: "Choose a year" },
                ...gradYearOptions().map((y) => ({ value: String(y), label: String(y) })),
              ]}
              triggerClassName={`ui-input mt-2 h-13 w-full justify-between text-[16px] ${gradYear ? "" : "text-subtle"}`}
              menuClassName="max-h-64 w-full overflow-y-auto"
            />
            {errors.gradYear && <p className="text-danger mt-1.5 text-sm">{errors.gradYear}</p>}
          </div>
        </div>
      )}

      <label className="border-line bg-surface flex cursor-pointer gap-3 rounded-2xl border p-4">
        <input
          type="checkbox"
          checked={whatsapp}
          onChange={(e) => setWhatsapp(e.target.checked)}
          className="ui-checkbox mt-0.5"
        />
        <span>
          <span className="text-fg block text-[16px] font-semibold">Reminders on WhatsApp</span>
          <span className="text-subtle block text-[15px] leading-relaxed">
            Round bookings, results and application updates. Turn off any time.
          </span>
        </span>
      </label>

      {formError && (
        <p role="alert" className="text-danger text-[15px]">
          {formError}
        </p>
      )}

      <div className="flex gap-3">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="border-line text-fg hover:bg-canvas rounded-2xl border px-5 py-4 text-[16px] font-semibold"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={pending}
          className="bg-fg text-canvas flex-1 rounded-2xl py-4 text-[17px] font-semibold transition-opacity disabled:opacity-60"
        >
          {pending ? "Saving…" : submitLabel}
        </button>
      </div>
    </form>
  );
}
