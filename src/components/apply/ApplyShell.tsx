import { Suspense } from "react";
import SiteHeader from "@/components/layout/SiteHeader";

function ApplySkeleton() {
  return (
    <div className="animate-pulse pt-6" aria-busy="true" aria-label="Loading">
      <div className="bg-line h-7 w-2/3 rounded-full" />
      <div className="bg-line mt-6 h-8 w-3/4 rounded-lg" />
      <div className="bg-line mt-3 h-4 w-full rounded" />
      <div className="border-line bg-surface mt-8 h-40 rounded-2xl border" />
      <div className="border-line bg-surface mt-4 h-40 rounded-2xl border" />
    </div>
  );
}

export default function ApplyShell({
  children,
  aside,
}: {
  children: React.ReactNode;
  aside?: React.ReactNode;
}) {
  if (!aside) {
    return (
      <>
        <SiteHeader />
        <main className="mx-auto w-full max-w-2xl px-4 pt-2 pb-32 md:px-6 md:pt-6 md:pb-20 lg:pb-20">
          <Suspense fallback={<ApplySkeleton />}>{children}</Suspense>
        </main>
      </>
    );
  }
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-2xl px-4 pt-2 pb-32 md:max-w-3xl md:px-6 md:pt-6 md:pb-32 lg:grid lg:max-w-6xl lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-12 lg:px-8 lg:pt-8 lg:pb-20">
        <div className="min-w-0">
          <Suspense fallback={<ApplySkeleton />}>{children}</Suspense>
        </div>
        <aside aria-label="About this step" className="sticky top-24 hidden pt-4 lg:block">
          <Suspense fallback={null}>{aside}</Suspense>
        </aside>
      </main>
    </>
  );
}
