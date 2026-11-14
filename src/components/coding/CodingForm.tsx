"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveCodingLinksAction } from "@/app/profile/coding/actions";
import {
  CODING_SITES,
  CODING_SITE_EXAMPLES,
  CODING_SITE_LABELS,
  type CodingSite,
} from "@/lib/lineupx/links";

type Props = {
  initial: Partial<Record<CodingSite, string>>;
  /** False until the LineupX key is set: links are only saved, nothing is sent. */
  live: boolean;
};

/** The five coding profile links. A username or the full profile link both work. */
export default function CodingForm({ initial, live }: Props) {
  const router = useRouter();
  const [values, setValues] = useState<Partial<Record<CodingSite, string>>>(initial);
  const [errors, setErrors] = useState<Partial<Record<CodingSite, string>>>({});
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  function save() {
    setMessage("");
    startTransition(async () => {
      const r = await saveCodingLinksAction(values);
      if (!r.ok) {
        setErrors(r.fieldErrors ?? {});
        setMessage(r.error);
        return;
      }
      setErrors({});
      setMessage(live ? "Saved. Sending to LineupX…" : "Saved.");
      router.refresh();
    });
  }

  return (
    <form
      className="mt-4 space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      noValidate
    >
      {CODING_SITES.map((site) => (
        <div key={site}>
          <label htmlFor={`lx-${site}`} className="text-fg block text-[15px] font-semibold">
            {CODING_SITE_LABELS[site]}
          </label>
          <input
            id={`lx-${site}`}
            value={values[site] ?? ""}
            onChange={(e) => {
              setValues((v) => ({ ...v, [site]: e.target.value }));
              if (errors[site]) setErrors((x) => ({ ...x, [site]: undefined }));
            }}
            placeholder={CODING_SITE_EXAMPLES[site]}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={300}
            aria-invalid={errors[site] ? true : undefined}
            aria-describedby={errors[site] ? `lx-${site}-error` : undefined}
            className="ui-input mt-1.5 w-full"
          />
          {errors[site] && (
            <p id={`lx-${site}-error`} className="text-danger mt-1 text-sm">
              {errors[site]}
            </p>
          )}
        </div>
      ))}
      <p aria-live="polite" className="text-subtle text-sm empty:hidden">
        {message}
      </p>
      <button
        type="submit"
        disabled={pending}
        className="bg-accent shadow-accent w-full rounded-2xl py-3.5 text-[16px] font-semibold text-white transition hover:brightness-95 disabled:opacity-60"
      >
        {pending ? "Saving…" : live ? "Save and send to LineupX" : "Save"}
      </button>
      <p className="text-subtle text-[13px] leading-relaxed">
        Leave a box empty to remove that link. Profiles must be public for LineupX to read them.
      </p>
    </form>
  );
}
