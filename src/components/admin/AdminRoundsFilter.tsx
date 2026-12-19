"use client";

import { useRouter } from "next/navigation";
import { Filter } from "lucide-react";
import Dropdown from "@/components/ui/Dropdown";

export default function AdminRoundsFilter({ value, options }: { value: string; options: { value: string; label: string }[] }) {
  const router = useRouter();
  return <Dropdown label="Filter rounds by status" value={value} options={options} icon={Filter} onChange={(next) => router.push(`/admin/rounds?tab=${encodeURIComponent(next)}`)} triggerClassName="border-line bg-surface rounded-lg border px-3 py-2" />;
}
