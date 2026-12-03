import Link from "@/components/ui/Link";
import { Megaphone } from "lucide-react";
import DismissAnnouncement from "@/components/landing/DismissAnnouncement";
import { ANNOUNCEMENT_ATTR, announcementId } from "@/lib/announcement";

export default function AnnouncementBanner({
  enabled,
  text,
  href,
  dismissible = true,
}: {
  enabled: boolean;
  text: string;
  href: string;
  /** False in the admin preview, where it can't be closed. */
  dismissible?: boolean;
}) {
  if (!enabled || !text.trim()) return null;
  const target = href.trim() || "/jobs";
  const isExternal = /^https?:\/\//i.test(target);
  const id = announcementId(text, href);
  return (
    <div className="border-line bg-accent-soft/75 border-b" data-announcement>
      {/* Hidden before paint when this exact announcement was closed (see ANNOUNCEMENT_SCRIPT). */}
      {dismissible && (
        <style>{`html[${ANNOUNCEMENT_ATTR}="${id}"] [data-announcement]{display:none}`}</style>
      )}
      <div className="mx-auto flex max-w-6xl items-center gap-2 py-1.5 pr-2 pl-4 text-[13px] font-medium md:px-6 md:text-[14px]">
        <span className="flex min-w-0 flex-1 items-center justify-center gap-2 text-center">
          <Megaphone size={15} className="text-accent shrink-0" aria-hidden />
          {isExternal ? (
            <a
              href={target}
              target="_blank"
              rel="noopener noreferrer"
              className="text-fg underline-offset-4 hover:underline"
            >
              {text}
            </a>
          ) : (
            <Link href={target} className="text-fg underline-offset-4 hover:underline">
              {text}
            </Link>
          )}
        </span>
        {dismissible && <DismissAnnouncement id={id} />}
      </div>
    </div>
  );
}
