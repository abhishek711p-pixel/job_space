import { Suspense } from "react";
import { redirect } from "next/navigation";
import { safeNextPath } from "@/lib/auth/next-path";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

async function RedirectToCareer({ searchParams }: { searchParams: SearchParams }): Promise<null> {
  const sp = await searchParams;
  const next = safeNextPath(sp.next, "/profile");
  const q = new URLSearchParams();
  if (sp.from === "resume" || sp.from === "linkedin") q.set("from", sp.from);
  else if (sp.from === "manual") q.set("edit", "1");
  if (next === "/passport" || next.startsWith("/qualify/book")) q.set("next", next);
  redirect(`/profile/career${q.size ? `?${q}` : ""}`);
  return null;
}

export default function CareerEditPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={null}>
      <RedirectToCareer searchParams={searchParams} />
    </Suspense>
  );
}
