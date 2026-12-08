"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { savePreferencesAction } from "@/app/jobs/[id]/apply/actions";
import {
  ChipGroup,
  FieldError,
  fieldLabel,
  LpaInput,
  parseLpa,
} from "@/components/apply/ProfileFields";
import { NOTICE_LABELS, NOTICE_PERIODS, type NoticePeriodValue } from "@/lib/validators/profile";

/**
 * Step 3 for a finished profile that predates these two questions: asks only what is
 * missing, saves it to the profile, and the page then shows the next step.
 */
export default function MissingPreferences({
  askExpectedCtc,
  askNoticePeriod,
  companyName,
}: {
  askExpectedCtc: boolean;
  askNoticePeriod: boolean;
  companyName: string;
}) {
  const router = useRouter();
  const [expectedText, setExpectedText] = useState("");
  const [notice, setNotice] = useState<NoticePeriodValue | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  const count = Number(askExpectedCtc) + Number(askNoticePeriod);

  function save() {
    setError("");
    startTransition(async () => {
      const result = await savePreferencesAction({
        ...(askExpectedCtc ? { expectedCtcLpa: parseLpa(expectedText) } : {}),
        ...(askNoticePeriod ? { noticePeriod: notice } : {}),
      });
      if (result.ok) {
        router.refresh();
        return;
      }
      setErrors(result.fieldErrors ?? {});
      setError(result.error);
    });
  }

  return (
    <section className="border-line bg-surface mt-4 rounded-2xl border p-5">
      <p className="text-fg text-[18px] font-bold">
        {count === 1 ? "One more answer" : "Two more answers"} to apply
      </p>
      <p className="text-subtle mt-1 text-[15px] leading-relaxed">
        {companyName} asks for {askExpectedCtc && askNoticePeriod ? "these" : "this"}. It saves to
        your profile, so you won&apos;t be asked again.
      </p>
      <div className="mt-5 space-y-5">
        {askExpectedCtc && (
          <div data-has-error={errors.expectedCtcLpa ? "" : undefined}>
            <label htmlFor="mp-expected" className={fieldLabel}>
              Expected CTC
            </label>
            <LpaInput
              id="mp-expected"
              value={expectedText}
              onChange={setExpectedText}
              invalid={Boolean(errors.expectedCtcLpa)}
            />
            <FieldError message={errors.expectedCtcLpa} />
          </div>
        )}
        {askNoticePeriod && (
          <ChipGroup<NoticePeriodValue>
            label="Notice period"
            options={NOTICE_PERIODS.map((value) => ({ value, label: NOTICE_LABELS[value] }))}
            value={notice ? [notice] : []}
            onChange={([value]) => setNotice(value ?? null)}
            error={errors.noticePeriod}
          />
        )}
      </div>
      {error && (
        <p role="alert" className="text-danger mt-4 text-sm">
          {error}
        </p>
      )}
      <button
        type="button"
        onClick={save}
        disabled={pending}
        className="bg-accent mt-5 w-full rounded-xl py-3.5 text-[16px] font-semibold text-white transition hover:brightness-95 disabled:opacity-60"
      >
        {pending ? "Saving…" : "Save and continue"}
      </button>
    </section>
  );
}
