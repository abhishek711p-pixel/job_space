import { Suspense } from "react";
import SiteHeader from "@/components/layout/SiteHeader";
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

export default function AccountShell({
  children,
  narrow = false,
}: {
  children: React.ReactNode;
  narrow?: boolean;
}) {
  return (
    <>
      <SiteHeader />
      <main
        className={`mx-auto w-full px-4 pt-2 pb-28 md:px-6 md:pt-8 md:pb-16 lg:px-8 lg:pt-10 lg:pb-20 lg:[&>h1]:text-[44px] lg:[&>h1]:leading-tight md:[&>h1:first-child]:mt-0 lg:[&>h1:first-child]:mt-0 ${
          narrow ? "max-w-md md:max-w-xl lg:max-w-2xl" : "max-w-2xl md:max-w-3xl lg:max-w-5xl"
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
