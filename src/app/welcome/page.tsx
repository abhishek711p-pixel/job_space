import { Suspense } from "react";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { afterSignInPath, finishProfileHref, signInHref } from "@/lib/auth/next-path";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

async function Welcome({ searchParams }: { searchParams: SearchParams }): Promise<null> {
  const next = afterSignInPath((await searchParams).next);
  const user = await requireUser(next, { allowUnfinished: true });
  if (!user.name) redirect(signInHref(next));

  // Straight back to where sign-in started. An unfinished profile is finished on the
  // way: inside the apply flow when a job is involved, else on the career page.
  redirect(user.profileDone ? next : finishProfileHref(next));
  return null;
}

export default function WelcomePage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={null}>
      <Welcome searchParams={searchParams} />
    </Suspense>
  );
}
