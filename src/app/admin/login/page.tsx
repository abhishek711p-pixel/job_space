import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import BrandLogo from "@/components/layout/BrandLogo";
import LoginForm from "./LoginForm";
import { getAdmin, isAdminLoginConfigured, safeAdminNext } from "@/lib/admin/auth";

export const metadata: Metadata = {
  title: "Admin sign in · Job Space",
  robots: { index: false, follow: false },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

async function Gate({ searchParams }: { searchParams: SearchParams }) {
  const next = safeAdminNext((await searchParams).next);
  if (await getAdmin()) redirect(next);

  if (!isAdminLoginConfigured()) {
    return (
      <p className="text-subtle mt-6 text-[15px] leading-relaxed">
        Admin login isn&apos;t set up on this server. Add ADMIN_EMAIL and ADMIN_PASSWORD_HASH to the
        environment (see .env.example), then restart.
      </p>
    );
  }
  return <LoginForm next={next} />;
}

export default function AdminLoginPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <main className="bg-canvas grid min-h-dvh place-items-center px-4 py-10">
      <div className="border-line bg-surface w-full max-w-sm rounded-3xl border p-6 shadow-sm md:p-8">
        <div className="flex items-center gap-2.5">
          <BrandLogo size={30} />
          <span className="text-fg font-semibold">
            Job Space <span className="text-subtle font-normal">Admin</span>
          </span>
        </div>
        <h1 className="text-fg mt-6 text-[24px] font-bold tracking-tight">Admin sign in</h1>
        <p className="text-subtle mt-1 text-[14px]">For the Job Space team only.</p>
        <Suspense fallback={<div className="bg-line mt-6 h-52 animate-pulse rounded-xl" />}>
          <Gate searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
