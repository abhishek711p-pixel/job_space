import Link from "@/components/ui/Link";
import { Megaphone } from "lucide-react";

export default function AnnouncementBanner({
  enabled,
  text,
  href,
}: {
  enabled: boolean;
  text: string;
  href: string;
}) {
  if (!enabled || !text.trim()) return null;
  const target = href.trim() || "/jobs";
  const isExternal = /^https?:\/\//i.test(target);
  return (
    <div className="border-line bg-accent-soft/75 border-b">
      <div className="mx-auto flex max-w-6xl items-center justify-center gap-2 px-4 py-2 text-center text-[13px] font-medium md:px-6 md:text-[14px]">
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
      </div>
    </div>
  );
}
