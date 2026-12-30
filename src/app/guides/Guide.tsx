import type { ReactNode } from "react";
import Link from "@/components/ui/Link";
import SiteHeader from "@/components/layout/SiteHeader";
import Footer from "@/components/layout/Footer";
import BottomNav from "@/components/layout/BottomNav";

export default function Guide({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-5 py-10">
        <article className="space-y-5 text-base leading-7 [&_a]:underline [&_a]:underline-offset-4">
          <p className="text-subtle text-sm">Job Space by PW Skills</p>
          <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
          {children}
        </article>
        <nav aria-label="Related resources" className="mt-10 flex flex-wrap gap-5 border-t border-line pt-5 text-sm font-semibold">
          <Link href="/jobs">Browse jobs</Link>
          <Link href="/passport/sample">See a sample Passport</Link>
          <Link href="/guides/fresher-jobs">Fresher job guide</Link>
          <Link href="/guides/qualification-round">Qualification guide</Link>
        </nav>
      </main>
      <Footer reserveBottomBar />
      <BottomNav />
    </>
  );
}
