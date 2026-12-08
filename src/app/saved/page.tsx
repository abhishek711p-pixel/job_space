import type { Metadata } from "next";
import AccountShell from "@/components/account/AccountShell";
import SavedJobsView from "@/components/jobs/SavedJobsView";
import { requireUser } from "@/lib/auth/session";
import { getPublishedCmsConfig } from "@/lib/services/cms";

export const metadata: Metadata = { title: "Saved jobs | Job Space", robots: { index: false } };

// Saving needs an account, so the list does too.
async function Saved() {
  const [, cms] = await Promise.all([requireUser("/saved"), getPublishedCmsConfig()]);
  const copy = cms.content.jobs;
  return (
    <>
      <h1 className="text-fg mt-4 text-[28px] font-bold tracking-tight">{copy.savedTitle}</h1>
      <SavedJobsView
        levels={cms.levels}
        emptyTitle={copy.savedEmptyTitle}
        emptyBody={copy.savedEmptyBody}
        errorBody={copy.savedErrorBody}
      />
    </>
  );
}

export default function SavedPage() {
  return (
    <AccountShell desktopBack={false}>
      <Saved />
    </AccountShell>
  );
}
