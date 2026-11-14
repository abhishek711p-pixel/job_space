import { Suspense } from "react";
import MobileHeader from "@/components/layout/MobileHeader";
import BottomNav from "@/components/layout/BottomNav";
import SectionBoundary from "@/components/feedback/SectionBoundary";

function AccountSkeleton() {
  return (
    <div className="animate-pulse pt-6" aria-busy="true" aria-label="Loading">
      <div className="bg-line h-8 w-1/2 rounded-lg" />
      <div className="bg-line mt-3 h-4 w-3/4 rounded" />
      <div className="border-line bg-surface mt-8 h-44 rounded-2xl border" />
    </div>
  );
}

/**
 * My space. Phones: header, one column and the bottom tabs. Laptops: the page
 * beside the My space rail, which the root layout shows on every page.
 */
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
      <main
        className={`mx-auto w-full px-4 pb-32 lg:px-8 lg:pt-12 lg:pb-20 lg:[&>h1]:mt-0 lg:[&>h1]:text-[44px] lg:[&>h1]:leading-tight ${
          narrow ? "max-w-md lg:max-w-2xl" : "max-w-2xl lg:max-w-5xl"
        }`}
      >
        <Suspense fallback={<AccountSkeleton />}>
          <SectionBoundary what="this page">{children}</SectionBoundary>
        </Suspense>
      </main>
      <BottomNav />
    </>
  );
}
