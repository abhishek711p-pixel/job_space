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
export default function ApplyShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <MobileHeader />
      <main className="mx-auto max-w-2xl px-4 pb-36">
        <Suspense fallback={<ApplySkeleton />}>{children}</Suspense>
      </main>
    </>
  );
}
