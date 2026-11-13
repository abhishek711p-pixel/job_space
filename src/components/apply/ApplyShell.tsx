import { Suspense } from "react";
import MobileHeader from "@/components/layout/MobileHeader";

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

/**
 * Focused layout for the apply and qualification steps: header, no bottom tabs,
 * room at the bottom for each step's sticky action bar.
 */
export default function ApplyShell({
  children,
  aside,
}: {
  children: React.ReactNode;
  /** Right column on laptops (see FlowAside). Phones never render it. */
  aside?: React.ReactNode;
}) {
  if (!aside) {
    return (
      <>
        <MobileHeader />
        <main className="mx-auto max-w-2xl px-4 pb-36 lg:pb-20">
          <Suspense fallback={<ApplySkeleton />}>{children}</Suspense>
        </main>
      </>
    );
  }
  return (
    <>
      <MobileHeader />
      <main className="mx-auto max-w-2xl px-4 pb-36 lg:grid lg:max-w-6xl lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-12 lg:px-6 lg:pb-20">
        <div className="min-w-0">
          <Suspense fallback={<ApplySkeleton />}>{children}</Suspense>
        </div>
        <aside aria-label="About this step" className="sticky top-24 hidden pt-6 lg:block">
          <Suspense fallback={null}>{aside}</Suspense>
        </aside>
      </main>
    </>
  );
}
