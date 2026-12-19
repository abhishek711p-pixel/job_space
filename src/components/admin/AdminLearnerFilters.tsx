"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { ArrowUpDown, Filter } from "lucide-react";
import Dropdown from "@/components/ui/Dropdown";

export default function AdminLearnerFilters({ filter, sort, options }: { filter: string; sort: string; options: { value: string; label: string }[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();

  function update(key: "filter" | "sort", value: string, defaultValue: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value === defaultValue) params.delete(key);
    else params.set(key, value);
    params.delete("cursor");
    params.delete("dir");
    const query = params.toString();
    router.push(`/admin/learners${query ? `?${query}` : ""}`);
  }

  const triggerClassName = "border-line bg-surface rounded-lg border px-3 py-2";
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Dropdown label="Filter learners" icon={Filter} value={filter} options={options} onChange={(value) => update("filter", value, "registered")} triggerClassName={triggerClassName} />
      <Dropdown label="Sort learners" icon={ArrowUpDown} value={sort} options={[{ value: "newest", label: "Newest" }, { value: "name_asc", label: "Name A-Z" }]} onChange={(value) => update("sort", value, "newest")} triggerClassName={triggerClassName} />
    </div>
  );
}
