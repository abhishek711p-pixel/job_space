import MobileHeader from "@/components/layout/MobileHeader";
import BottomNav from "@/components/layout/BottomNav";
import Hero from "@/components/landing/Hero";
import { getLandingData } from "@/lib/services/jobs";

export const revalidate = 300;

export default async function HomePage() {
  const data = await getLandingData();

  const chips = [
    { label: "Internships", href: "/jobs?type=INTERNSHIP", icon: "book", count: data.counts.internships },
    { label: "Freshers", href: "/jobs?experience=fresher", icon: "user", count: data.counts.freshers },
    { label: "Remote", href: "/jobs?workMode=REMOTE", icon: "house", count: data.counts.remote },
    ...data.categories.map((c) => ({
      label: c.name,
      href: `/jobs?category=${c.slug}`,
      icon: c.icon,
      count: c.count,
    })),
  ]
    .filter((c) => c.count > 0)
    .map(({ label, href, icon }) => ({ label, href, icon }));

  return (
    <>
      <MobileHeader />
      <main className="pb-24 md:pb-0">
        <Hero totalJobs={data.total} cities={data.cities} chips={chips} />
      </main>
      <BottomNav />
    </>
  );
}