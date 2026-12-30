import type { Metadata } from "next";
import SiteHeader from "@/components/layout/SiteHeader";
import BackButton from "@/components/ui/BackButton";
import BottomNav from "@/components/layout/BottomNav";
import SamplePassportView from "@/components/passport/SamplePassportView";

export const metadata: Metadata = {
  alternates: { canonical: "/passport/sample" },
  title: "What a PW Job Passport looks like | Job Space",
  description: "Your level, scores and skills, verified by one proctored round.",
};

export default function SamplePassportPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-md px-4 pt-2 pb-28 md:px-6 md:pt-8 md:pb-16">
        <BackButton className="h-9" />
        <SamplePassportView />
      </main>
      <BottomNav />
    </>
  );
}
