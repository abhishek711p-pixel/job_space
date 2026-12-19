"use client";

import { useRouter } from "next/navigation";
import { Briefcase } from "lucide-react";
import Dropdown from "@/components/ui/Dropdown";

export default function AdminApplicationJobFilter({ jobId, status, jobs }: { jobId: string; status?: string; jobs: { value: string; label: string }[] }) {
  const router = useRouter();
  return <Dropdown label="Filter applications by job" icon={Briefcase} value={jobId} options={[{ value: "", label: "All jobs" }, ...jobs]} onChange={(value) => {
    const params = new URLSearchParams();
    if (value) params.set("job", value);
    if (status) params.set("status", status);
    const query = params.toString();
    router.push(`/admin/applications${query ? `?${query}` : ""}`);
  }} triggerClassName="w-full" />;
}
