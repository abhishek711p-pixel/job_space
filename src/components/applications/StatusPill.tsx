import { X } from "lucide-react";
import {
  APPLICATION_STATUS_LABELS,
  APPLICATION_STATUS_TONE,
  type ApplicationStatusValue,
} from "@/lib/applications/status";

const TONE_CLASS = {
  neutral: "bg-canvas text-fg border-line border",
  progress: "bg-accent-soft text-fg",
  good: "bg-success-soft text-success",
  bad: "bg-danger-soft text-danger",
} as const;

export default function StatusPill({ status }: { status: ApplicationStatusValue }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[13px] font-semibold ${
        TONE_CLASS[APPLICATION_STATUS_TONE[status]]
      }`}
    >
      {status === "NOT_SELECTED" && <X size={14} strokeWidth={2.75} aria-hidden />}
      {APPLICATION_STATUS_LABELS[status]}
    </span>
  );
}
