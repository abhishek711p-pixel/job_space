"use client";

import PhotoPicker from "@/components/account/PhotoPicker";
import Link from "@/components/ui/Link";
import {
  BookOpen,
  Bookmark,
  Briefcase,
  Building2,
  ChevronRight,
  Code2,
  FileText,
  Lock,
  MessageCircle,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { signOutAction } from "@/app/signin/actions";
import { clearSaved } from "@/lib/saved-jobs";

type Props = {
  name: string;
  photoUrl: string | null;
  profileComplete: boolean;
};

const card = "border-line bg-surface overflow-hidden rounded-2xl border";
const row = "flex min-h-[3.75rem] items-center gap-4 px-4";
const divider = "divide-line divide-y";

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <h2 className="text-subtle mt-8 mb-2 px-1 text-[15px]">{children}</h2>;
}

function LinkRow({ href, icon: Icon, label }: { href: string; icon: LucideIcon; label: string }) {
  const external = href.startsWith("mailto:");
  const content = (
    <>
      <Icon size={21} strokeWidth={1.7} className="text-fg shrink-0" aria-hidden />
      <span className="text-fg flex-1 text-[17px]">{label}</span>
      <ChevronRight size={18} className="text-subtle shrink-0" aria-hidden />
    </>
  );
  return (
    <li>
      {external ? (
        <a href={href} className={`${row} hover:bg-canvas transition-colors`}>
          {content}
        </a>
      ) : (
        <Link href={href} className={`${row} hover:bg-canvas transition-colors`}>
          {content}
        </Link>
      )}
    </li>
  );
}

export default function MeView({ name, photoUrl, profileComplete }: Props) {
  return (
    <>
      <div className={`${card} mt-6 flex items-center gap-4 p-4`}>
        <PhotoPicker name={name} photoUrl={photoUrl} />
        <Link
          href="/profile/edit"
          className="hover:bg-canvas -my-2 -mr-2 flex min-w-0 flex-1 items-center gap-3 rounded-xl py-2 pr-2 pl-1 transition-colors"
        >
          <span className="min-w-0 flex-1">
            <span className="text-fg block truncate text-[21px] font-bold tracking-tight">
              {name}
            </span>
            <span className="text-subtle block text-[16px]">
              {profileComplete ? "Profile complete · Edit" : "Finish your profile"}
            </span>
          </span>
          <ChevronRight size={20} className="text-subtle shrink-0" aria-hidden />
        </Link>
      </div>

      <ul className={`${card} ${divider} mt-3`}>
        <LinkRow href="/profile/career" icon={Briefcase} label="Career profile and resume" />
        <LinkRow href="/profile/coding" icon={Code2} label="Coding Arena & Rankings" />
        <LinkRow href="/saved" icon={Bookmark} label="Saved jobs" />
      </ul>

      <SectionLabel>Job Space</SectionLabel>
      <ul className={`${card} ${divider}`}>
        <LinkRow href="/#how" icon={BookOpen} label="How it works" />
        <LinkRow href="/recruiters" icon={Building2} label="For recruiters" />
        <LinkRow href="mailto:support@pwskills.com" icon={MessageCircle} label="Help and support" />
        <LinkRow href="/privacy" icon={Lock} label="Privacy Policy" />
        <LinkRow href="/terms" icon={FileText} label="Terms of Service" />
      </ul>

      <form action={signOutAction} onSubmit={clearSaved} className="mt-8">
        <button
          type="submit"
          className={`${card} text-danger hover:bg-danger-soft w-full py-4 text-[17px] font-semibold transition-colors`}
        >
          Sign out
        </button>
      </form>

      <p className="text-muted mt-6 text-center text-sm">Job Space by PW Skills</p>
    </>
  );
}
