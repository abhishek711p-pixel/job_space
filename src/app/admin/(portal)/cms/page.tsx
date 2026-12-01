import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import CmsWorkspace from "@/components/admin/cms/CmsWorkspace";
import { requireAdmin } from "@/lib/admin/auth";
import { getAdminCmsWorkspace } from "@/lib/services/cms";

export const metadata: Metadata = {
  title: "Content Management · Admin · Job Space",
};

async function CmsLoader() {
  await connection();
  await requireAdmin("/admin/cms");
  const initial = await getAdminCmsWorkspace();
  return <CmsWorkspace initial={initial} />;
}

export default function AdminCmsPage() {
  return (
    <Suspense fallback={<div className="bg-line h-96 animate-pulse rounded-2xl" />}>
      <CmsLoader />
    </Suspense>
  );
}
