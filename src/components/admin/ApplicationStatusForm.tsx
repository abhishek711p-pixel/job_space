"use client";

import { useActionState, useState } from "react";
import Dropdown from "@/components/ui/Dropdown";
import { setApplicationStatusAction, type StatusFormState } from "@/app/admin/applications/actions";
import {
  APPLICATION_STATUSES,
  APPLICATION_STATUS_LABELS,
  type ApplicationStatusValue,
} from "@/lib/applications/status";

type Props = { id: string; status: ApplicationStatusValue; note: string | null };

/** Status and a note the learner sees, for one application. */
export default function ApplicationStatusForm({ id, status, note }: Props) {
  const [state, action, pending] = useActionState<StatusFormState, FormData>(
    setApplicationStatusAction,
    {},
  );
  const [value, setValue] = useState<string>(status);

  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="id" value={id} />
      <Dropdown
        name="status"
        label="Application status"
        value={value}
        onChange={setValue}
        options={APPLICATION_STATUSES.map((s) => ({
          value: s,
          label: APPLICATION_STATUS_LABELS[s],
        }))}
        triggerClassName="border-line bg-surface text-fg w-full justify-between rounded-lg border px-3 py-2 text-sm font-medium"
      />
      <textarea
        name="note"
        defaultValue={note ?? ""}
        maxLength={500}
        rows={2}
        placeholder="Note to the candidate (optional)"
        aria-label="Note to the candidate"
        className="ui-input w-full text-sm"
      />
      <div className="flex items-center gap-2">
        <button
          type="submit"
          disabled={pending}
          className="bg-fg text-canvas rounded-lg px-3 py-1.5 text-sm font-semibold disabled:opacity-60"
        >
          {pending ? "Saving…" : "Save"}
        </button>
        <span aria-live="polite" className={`text-sm ${state.ok ? "text-success" : "text-danger"}`}>
          {state.message}
        </span>
      </div>
    </form>
  );
}
