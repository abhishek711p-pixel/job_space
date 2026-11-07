import { Suspense } from "react";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { isApplyPath, safeNextPath } from "@/lib/auth/next-path";
import { isLearnerProfileComplete } from "@/lib/services/profile";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/**
 * Right after sign in. Anyone without a career profile builds it first, then
 * books their Qualification round. People who came from Apply already get the
 * same steps on the apply page, so they go straight back there.
 */
async function Welcome({ searchParams }: { searchParams: SearchParams }): Promise<null> {
  const next = safeNextPath((await searchParams).next, "/");
  const user = await requireUser(next);
  if (!user.name) redirect(`/signin?next=${encodeURIComponent(next)}`);

  if (!isApplyPath(next) && !(await isLearnerProfileComplete(user.id))) {
    redirect(`/profile/career?next=${encodeURIComponent("/qualify/book")}`);
  }
  redirect(next);
  return null;
}

export default function WelcomePage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={null}>
      <Welcome searchParams={searchParams} />
    </Suspense>
  );
}
