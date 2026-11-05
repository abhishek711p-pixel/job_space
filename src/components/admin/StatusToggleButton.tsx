import { setJobStatusAction } from "@/app/admin/actions";
import type { JobStatusValue } from "@/lib/constants";

export default function StatusToggleButton({ id, status }: { id: string; status: JobStatusValue }) {
  const next = status === "PUBLISHED" ? "CLOSED" : "PUBLISHED";
  const label = next === "CLOSED" ? "Close" : "Publish";

  return (
    <form action={setJobStatusAction.bind(null, id, next)}>
      <button
        type="submit"
        className="border-line text-fg hover:bg-canvas rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors"
      >
        {label}
      </button>
    </form>
  );
}
