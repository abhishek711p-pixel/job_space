import { Suspense } from "react";
import MobileHeader from "@/components/layout/MobileHeader";
import BottomNav from "@/components/layout/BottomNav";
import MySpaceNav, { type MySpaceSection } from "@/components/account/MySpaceNav";

function AccountSkeleton() {
  return (
    <div className="animate-pulse pt-6" aria-busy="true" aria-label="Loading">
      <div className="bg-line h-8 w-1/2 rounded-lg" />
      <div className="bg-line mt-3 h-4 w-3/4 rounded" />
      <div className="border-line bg-surface mt-8 h-44 rounded-2xl border" />
    </div>
  );
}

function NavSkeleton() {
  return (
    <div className="space-y-2" aria-hidden>
      {Array.from({ length: 5 }, (_, i) => (
        <div key={i} className="bg-line/60 h-11 rounded-xl" />
      ))}
    </div>
  );
}

/**
 * My space. Phones: header, one column and the bottom tabs. Laptops: the sidebar
 * from the desktop design (Overview, Applications, Saved, Qualification, Passport,
 * Profile, Sign out) beside the page.
 */
export default function AccountShell({
  children,
  narrow = false,
  section,
}: {
  children: React.ReactNode;
  /** Phone width column, for card-like pages such as Passport. */
  narrow?: boolean;
  /** Which sidebar item is selected on laptops. */
  section?: MySpaceSection;
}) {
  return (
    <>
      <MobileHeader />
      <div className="mx-auto max-w-6xl lg:grid lg:grid-cols-[232px_minmax(0,1fr)] lg:gap-8 lg:px-6 lg:pt-12">
        <aside className="sticky top-24 hidden self-start lg:block">
          <Suspense fallback={<NavSkeleton />}>
            <MySpaceNav current={section} />
          </Suspense>
        </aside>
        <main
          className={`mx-auto w-full px-4 pb-32 lg:mx-0 lg:px-0 lg:pb-20 lg:[&>h1]:mt-0 lg:[&>h1]:text-[44px] lg:[&>h1]:leading-tight ${
            narrow ? "max-w-md lg:max-w-2xl" : "max-w-2xl lg:max-w-none"
          }`}
        >
          <Suspense fallback={<AccountSkeleton />}>{children}</Suspense>
        </main>
      </div>
      <BottomNav />
    </>
  );
}
