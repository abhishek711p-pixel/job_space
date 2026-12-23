import type { Metadata } from "next";
import { Suspense } from "react";
import { LogOut } from "lucide-react";
import ThemeToggle from "@/components/layout/ThemeToggle";
import { requireAdmin } from "@/lib/admin/auth";
import { adminLogoutAction } from "@/app/admin/login/actions";
import SectionBoundary from "@/components/feedback/SectionBoundary";
import AdminRefresh from "@/components/admin/AdminRefresh";
import AdminShell from "@/components/admin/AdminNav";

export const metadata: Metadata = {
  title: "Admin Job Space",
  robots: { index: false, follow: false },
};

async function AdminGate({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return <><AdminRefresh />{children}</>;
}

function GateSkeleton() {
  return (
    <div className="animate-pulse" aria-busy="true" aria-label="Loading">
      <div className="bg-line h-8 w-48 rounded-lg" />
      <div className="border-line bg-surface mt-6 h-64 rounded-lg border" />
    </div>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const headerActions = (
    <>
      <ThemeToggle />
      <form action={adminLogoutAction}>
        <button
          type="submit"
          aria-label="Sign out"
          className="text-subtle hover:bg-canvas hover:text-fg flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors"
        >
          <LogOut size={16} aria-hidden />
          <span className="hidden sm:inline">Sign out</span>
        </button>
      </form>
    </>
  );

  return (
    <AdminShell headerActions={headerActions}>
      <Suspense fallback={<GateSkeleton />}>
        <SectionBoundary what="this page">
          <AdminGate>{children}</AdminGate>
        </SectionBoundary>
      </Suspense>
    </AdminShell>
  );
}
