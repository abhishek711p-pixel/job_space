"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { savePreferencesAction } from "@/app/jobs/[id]/apply/actions";
import { ChipGroup } from "@/components/apply/ProfileFields";
import { NOTICE_LABELS, NOTICE_PERIODS, type NoticePeriodValue } from "@/lib/validators/profile";

export default function MissingPreferences({ companyName }: { companyName: string }) {
  const router = useRouter();
  const [notice, setNotice] = useState<NoticePeriodValue | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function save() {
    setError("");
    startTransition(async () => {
      const result = await savePreferencesAction({ noticePeriod: notice });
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
      <p className="text-fg text-[18px] font-bold">One more answer to apply</p>
      <p className="text-subtle mt-1 text-[15px] leading-relaxed">
        {companyName} asks for your notice period. It saves to your profile, so you won&apos;t be
        asked again.
      </p>
      <div className="mt-5 space-y-5">
        <ChipGroup<NoticePeriodValue>
          label="Notice period"
          options={NOTICE_PERIODS.map((value) => ({ value, label: NOTICE_LABELS[value] }))}
          value={notice ? [notice] : []}
          onChange={([value]) => setNotice(value ?? null)}
          error={errors.noticePeriod}
        />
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
