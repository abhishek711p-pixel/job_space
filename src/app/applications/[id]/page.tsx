import { jobPath } from "@/lib/jobs/paths";
import { getApplyJob } from "@/lib/services/apply-job";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import AccountShell from "@/components/account/AccountShell";
import NotSelectedGrowth from "@/components/growth/NotSelectedGrowth";
import { requireUser } from "@/lib/auth/session";
import { getNotSelectedView } from "@/lib/services/growth";
import { prisma } from "@/lib/db";

export const metadata: Metadata = {
  title: "Your next step | Job Space",
  robots: { index: false },
};

type Params = Promise<{ id: string }>;

async function NotSelected({ params }: { params: Params }) {
  const { id } = await params;
  const user = await requireUser(`/applications/${id}`);
  const view = await getNotSelectedView(user.id, id);
  if (!view) {
    // Their own application that isn't "Not selected": its job page shows where it stands.
    const own = await prisma.application.findFirst({
      where: { id, userId: user.id },
      select: { jobId: true },
    });
    if (own) {
      const job = await getApplyJob(own.jobId);
      redirect(jobPath(job ?? { id: own.jobId }));
    }
    notFound();
  }
  return <NotSelectedGrowth view={view} now={new Date()} />;
}

export default function NotSelectedPage({ params }: { params: Params }) {
  return (
    <AccountShell desktopBack={false}>
      <NotSelected params={params} />
    </AccountShell>
  );
}
