import { Suspense } from "react";
import { ArrowRight } from "lucide-react";
import Link from "@/components/ui/Link";
import { signInHref } from "@/lib/auth/next-path";
import { getSessionUser } from "@/lib/auth/session";

const GUEST_HREF = signInHref("/passport");

function PillLink({ href, compact, text }: { href: string; compact: boolean; text: string }) {
  return (
    <Link
      href={href}
      className={
        compact
          ? "border-line bg-surface text-fg hover:bg-canvas inline-flex max-w-full items-center gap-2 rounded-full border py-1 pr-1 pl-3.5 text-[14px] font-medium shadow-sm transition-colors"
          : "border-line bg-surface text-fg hover:bg-canvas hidden items-center gap-3 rounded-full border py-1.5 pr-1.5 pl-4 text-[15px] font-medium shadow-sm transition-colors md:inline-flex"
      }
    >
      <span className={compact ? "truncate" : undefined}>{text}</span>
      <span
        className={`bg-canvas grid shrink-0 place-items-center rounded-full ${
          compact ? "h-6 w-6" : "h-7 w-7"
        }`}
      >
        <ArrowRight size={compact ? 13 : 14} aria-hidden />
      </span>
    </Link>
  );
}

async function SessionPill({ compact, text }: { compact: boolean; text: string }) {
  const user = await getSessionUser();
  return <PillLink href={user ? "/passport" : GUEST_HREF} compact={compact} text={text} />;
}

/**
 * Top promo pill: signed-in learners go to their passport; signed-out visitors
 * go to sign in with /passport queued as next.
 */
export default function PassportPromoPill({
  compact = false,
  visible = true,
  text = "New: add skills to your PW Job Passport",
}: {
  compact?: boolean;
  visible?: boolean;
  text?: string;
}) {
  if (!visible || !text.trim()) return null;
  return (
    <Suspense fallback={<PillLink href={GUEST_HREF} compact={compact} text={text} />}>
      <SessionPill compact={compact} text={text} />
    </Suspense>
  );
}
