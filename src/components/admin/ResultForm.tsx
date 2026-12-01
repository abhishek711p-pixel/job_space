"use client";

import { useActionState } from "react";
import { declareResultAction, type ResultFormState } from "@/app/admin/rounds/actions";
import { AREA_LABELS } from "@/lib/qualify/rules";
import { passMarkPhrase, type LevelValue } from "@/lib/constants";
import type { CmsLevelConfig } from "@/lib/cms/types";

export default function ResultForm({
  bookingId,
  early,
  target,
  levels,
  areaLabels,
}: {
  bookingId: string;
  early: boolean;
  target: LevelValue;
  levels?: readonly CmsLevelConfig[];
  areaLabels?: readonly string[];
}) {
  const [state, action, pending] = useActionState<ResultFormState, FormData>(
    declareResultAction,
    {},
  );

  if (state.ok) {
    return (
      <p role="status" className="text-success text-sm font-semibold">
        {state.message}
      </p>
    );
  }

  const areas = areaLabels && areaLabels.length > 0 ? areaLabels : AREA_LABELS;

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="bookingId" value={bookingId} />
      <p className="text-subtle text-sm">
        Level {target} round. The overall score (average of the {areas.length} areas) passes with{" "}
        <span className="text-fg font-semibold">{passMarkPhrase(target, levels)}</span>.
      </p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {areas.map((label, i) => (
          <label key={label} className="block">
            <span className="text-subtle block text-xs font-semibold">{label} %</span>
            <input
              name={`area${i}`}
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={3}
              className="ui-input mt-1 h-10 text-[15px]"
              placeholder="0–100"
            />
          </label>
        ))}
      </div>
      {early && (
        <p className="text-accent text-sm">
          This round hasn&apos;t happened yet. Only save real scores.
        </p>
      )}
      {state.message && (
        <p role="alert" className="text-danger text-sm">
          {state.message}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={pending}
          className="bg-fg text-canvas rounded-xl px-4 py-2 text-sm font-semibold disabled:opacity-60"
        >
          {pending ? "Saving…" : "Save result"}
        </button>
        <button
          type="submit"
          name="absent"
          value="1"
          formNoValidate
          disabled={pending}
          className="border-line text-fg hover:bg-canvas rounded-xl border px-4 py-2 text-sm font-semibold disabled:opacity-60"
        >
          Mark absent
        </button>
      </div>
    </form>
  );
}
