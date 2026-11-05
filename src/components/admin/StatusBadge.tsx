import { JOB_STATUS_LABELS, type JobStatusValue } from "@/lib/constants";

const STYLES: Record<JobStatusValue, string> = {
  PUBLISHED: "bg-success-soft text-success",
  CLOSED: "bg-line text-subtle",
  DRAFT: "bg-accent-soft text-accent",
  PENDING_APPROVAL: "bg-accent-soft text-accent",
  RETURNED: "bg-accent-soft text-accent",
};

export default function StatusBadge({ status }: { status: JobStatusValue }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${STYLES[status]}`}
    >
      {JOB_STATUS_LABELS[status]}
    </span>
  );
}
