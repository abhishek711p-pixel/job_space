import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import CmsWorkspace from "@/components/admin/cms/CmsWorkspace";
import { requireAdmin } from "@/lib/admin/auth";
import { resolveCmsSection } from "@/lib/cms/registry";
import { getAdminCmsWorkspace } from "@/lib/services/cms";

export const metadata: Metadata = {
  title: "Content Management · Admin · Job Space",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

async function CmsLoader({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  await requireAdmin("/admin/cms");
  const params = await searchParams;
  const rawSection = typeof params.section === "string" ? params.section : undefined;
  const initialSection = resolveCmsSection(rawSection);
  const initial = await getAdminCmsWorkspace();
  return <CmsWorkspace initial={initial} initialSection={initialSection} />;
}

export default function AdminCmsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<div className="bg-line h-96 animate-pulse rounded-2xl" />}>
      <CmsLoader searchParams={searchParams} />
    </Suspense>
  );
}
