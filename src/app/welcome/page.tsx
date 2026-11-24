import { Suspense } from "react";
import { redirect } from "next/navigation";
import { finishSignUpHref, requireUser } from "@/lib/auth/session";
import { isApplyPath, safeNextPath } from "@/lib/auth/next-path";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

async function Welcome({ searchParams }: { searchParams: SearchParams }): Promise<null> {
  const next = safeNextPath((await searchParams).next, "/");
  const user = await requireUser(next, { allowUnfinished: true });
  if (!user.name) redirect(`/signin?next=${encodeURIComponent(next)}`);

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
