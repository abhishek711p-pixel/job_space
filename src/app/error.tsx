"use client";

import { useEffect } from "react";
import Link from "@/components/ui/Link";
import BrandLogo from "@/components/layout/BrandLogo";
import BottomNav from "@/components/layout/BottomNav";
import SectionError from "@/components/feedback/SectionError";

/**
 * Last resort when a whole page fails (lists have their own SectionBoundary).
 * Keeps a header and the phone tabs so the learner can still move around.
 */
export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <>
      <header className="border-line bg-canvas/90 sticky top-0 z-40 border-b backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center px-4 md:h-16 md:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <BrandLogo size={30} />
            <span className="text-fg text-[16px] font-semibold tracking-tight">Job Space</span>
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-md px-4 pt-6 pb-32 md:pt-16">
        <SectionError what="this page" reset={reset} showHome />
      </main>
      <BottomNav />
    </>
  );
}
