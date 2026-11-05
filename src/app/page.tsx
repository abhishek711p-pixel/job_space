import MobileHeader from "@/components/layout/MobileHeader";
import BottomNav from "@/components/layout/BottomNav";
import Hero from "@/components/landing/Hero";

export default function HomePage() {
  return (
    <>
      <MobileHeader />
      <main className="pb-24 md:pb-0">
        <Hero />
      </main>
      <BottomNav />
    </>
  );
}