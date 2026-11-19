import { Suspense } from "react";
import { redirect } from "next/navigation";
import { finishSignUpHref, requireUser } from "@/lib/auth/session";
import { isApplyPath, safeNextPath } from "@/lib/auth/next-path";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/**
 * Right after sign in. Signing up asks for a resume, skills and experience, so anyone
 * without a saved profile builds it first and then goes where they were going. People
 * who came from Apply get the same step on the apply page, so they go straight back.
 */
async function Welcome({ searchParams }: { searchParams: SearchParams }): Promise<null> {
  const next = safeNextPath((await searchParams).next, "/");
  const user = await requireUser(next, { allowUnfinished: true });
  if (!user.name) redirect(`/signin?next=${encodeURIComponent(next)}`);

  // Signing up isn't finished until the profile is saved. Apply has the same step built in.
  if (!isApplyPath(next) && !user.profileDone) redirect(finishSignUpHref(next));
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
