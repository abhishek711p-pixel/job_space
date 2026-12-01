import type { Metadata } from "next";
import SiteHeader from "@/components/layout/SiteHeader";
import BottomNav from "@/components/layout/BottomNav";
import SamplePassportView from "@/components/passport/SamplePassportView";

export const metadata: Metadata = {
  title: "What a PW Job Passport looks like | Job Space",
  description:
    "One proctored Qualification round sets your level. Your passport shows employers your scores and skills.",
};

export default function SamplePassportPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-md px-4 pt-2 pb-28 md:px-6 md:pt-8 md:pb-16">
        <SamplePassportView />
      </main>
      <BottomNav />
    </>
  );
}
