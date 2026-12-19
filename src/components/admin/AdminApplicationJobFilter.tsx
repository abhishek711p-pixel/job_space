"use client";

import { useRouter } from "next/navigation";
import { Briefcase, Filter } from "lucide-react";
import Dropdown from "@/components/ui/Dropdown";
import { APPLICATION_STATUSES, APPLICATION_STATUS_LABELS } from "@/lib/applications/status";

export default function AdminApplicationJobFilter({
  jobId,
  status,
  jobs,
}: {
  jobId: string;
  status?: string;
  jobs: { value: string; label: string }[];
}) {
  const router = useRouter();

  function applyFilters(job: string, nextStatus: string) {
    const params = new URLSearchParams();
    if (job) params.set("job", job);
    if (nextStatus) params.set("status", nextStatus);
    const query = params.toString();
    router.push(`/admin/applications${query ? `?${query}` : ""}`);
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Dropdown
        label="Filter by application status"
        icon={Filter}
        value={status ?? ""}
        options={[
          { value: "", label: "All statuses" },
          ...APPLICATION_STATUSES.map((value) => ({ value, label: APPLICATION_STATUS_LABELS[value] })),
        ]}
        onChange={(value) => applyFilters(jobId, value)}
        triggerClassName="border-line bg-surface rounded-lg border px-3 py-2"
      />
      <Dropdown
        label="Filter applications by job"
        icon={Briefcase}
        value={jobId}
        options={[{ value: "", label: "All jobs" }, ...jobs]}
        onChange={(value) => applyFilters(value, status ?? "")}
        triggerClassName="border-line bg-surface rounded-lg border px-3 py-2"
      />
    </div>
  );
}
