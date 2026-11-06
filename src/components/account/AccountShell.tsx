import { Suspense } from "react";
import MobileHeader from "@/components/layout/MobileHeader";
import BottomNav from "@/components/layout/BottomNav";

function AccountSkeleton() {
  return (
    <div className="animate-pulse pt-6" aria-busy="true" aria-label="Loading">
      <div className="bg-line h-8 w-1/2 rounded-lg" />
      <div className="bg-line mt-3 h-4 w-3/4 rounded" />
      <div className="border-line bg-surface mt-8 h-44 rounded-2xl border" />
    </div>
  );
}

/** Header, bottom nav, and a Suspense boundary for pages that read the signed in user. */
export default function AccountShell({
  children,
  narrow = false,
}: {
  children: React.ReactNode;
  /** Phone width column, for card-like pages such as Passport. */
  narrow?: boolean;
}) {
  return (
    <>
      <MobileHeader />
      <main className={`mx-auto px-4 pb-32 ${narrow ? "max-w-md" : "max-w-2xl"}`}>
        <Suspense fallback={<AccountSkeleton />}>{children}</Suspense>
      </main>
      <BottomNav />
    </>
  );
}
