import { setJobStatusAction } from "@/app/admin/actions";
import type { JobStatusValue } from "@/lib/constants";

export default function StatusToggleButton({ id, status }: { id: string; status: JobStatusValue }) {
  const next = status === "PUBLISHED" ? "CLOSED" : "PUBLISHED";
  const label = next === "CLOSED" ? "Close" : "Publish";

  return (
    <form action={setJobStatusAction.bind(null, id, next)}>
      <button
        type="submit"
        className="rounded-lg border border-line px-3 py-1.5 text-sm font-medium text-fg transition-colors hover:bg-canvas"
      >
        {label}
      </button>
    </form>
  );
}
