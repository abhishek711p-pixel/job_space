import type { Metadata } from "next";
import SiteHeader from "@/components/layout/SiteHeader";
import BottomNav from "@/components/layout/BottomNav";
import SamplePassportView from "@/components/passport/SamplePassportView";

export const metadata: Metadata = {
  title: "What a PW JOB Passport looks like | Job Space",
  description:
    "One proctored Qualification round sets your level. Your passport shows employers your scores and skills.",
};

export default function SamplePassportPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-md px-4 pb-32">
        <SamplePassportView />
      </main>
      <BottomNav />
    </>
  );
}
