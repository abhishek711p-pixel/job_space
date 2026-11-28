"use client";

import { useState, useSyncExternalStore, useTransition } from "react";
import PhotoPicker from "@/components/account/PhotoPicker";
import Link from "@/components/ui/Link";
import { useTheme } from "next-themes";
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
  Moon,
  Smartphone,
  Gauge,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import Switch from "@/components/ui/Switch";
import { setWhatsappAction } from "@/app/profile/actions";
import { signOutAction } from "@/app/signin/actions";
import { clearSaved } from "@/lib/saved-jobs";
import { setDataSaver, useDataSaver } from "@/lib/data-saver";

type Props = {
  name: string;
  photoUrl: string | null;
  profileComplete: boolean;
  whatsappOptIn: boolean;
  /** Jobs matched to the profile, rendered on the server. */
  picks?: React.ReactNode;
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

export default function MeView({ name, photoUrl, profileComplete, whatsappOptIn, picks }: Props) {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const isDark = mounted && resolvedTheme === "dark";

  const [whatsapp, setWhatsapp] = useState(whatsappOptIn);
  const dataSaver = useDataSaver();
  const [saveError, setSaveError] = useState("");
  const [pending, startTransition] = useTransition();

  function toggleWhatsapp(next: boolean) {
    setWhatsapp(next);
    setSaveError("");
    startTransition(async () => {
      const result = await setWhatsappAction(next);
      if (!result.ok) {
        setWhatsapp(!next);
        setSaveError("Couldn't save that. Sign in again and retry.");
      }
    });
  }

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
        <LinkRow href="/profile/coding" icon={Code2} label="Coding Portfolio" />
        <LinkRow href="/saved" icon={Bookmark} label="Saved jobs" />
      </ul>

      {picks}

      <SectionLabel>Preferences</SectionLabel>
      <ul className={`${card} ${divider}`}>
        <li className={row}>
          <Moon size={21} strokeWidth={1.7} className="text-fg shrink-0" aria-hidden />
          <span id="pref-dark" className="text-fg flex-1 text-[17px]">
            Dark mode
          </span>
          <Switch
            checked={isDark}
            onChange={(on) => setTheme(on ? "dark" : "light")}
            labelledBy="pref-dark"
            disabled={!mounted}
          />
        </li>
        <li className={row}>
          <Smartphone size={21} strokeWidth={1.7} className="text-fg shrink-0" aria-hidden />
          <span id="pref-whatsapp" className="text-fg flex-1 text-[17px]">
            WhatsApp updates
          </span>
          <Switch
            checked={whatsapp}
            onChange={toggleWhatsapp}
            labelledBy="pref-whatsapp"
            disabled={pending}
          />
        </li>
        <li className={row}>
          <Gauge size={21} strokeWidth={1.7} className="text-fg shrink-0" aria-hidden />
          <span className="min-w-0 flex-1">
            <span id="pref-saver" className="text-fg block text-[17px]">
              Data saver
            </span>
            <span id="pref-saver-help" className="text-subtle block text-[13px] leading-snug">
              No logos, no animations, pages load only when you open them. Turns on by itself when
              your phone saves data.
            </span>
          </span>
          <Switch
            checked={dataSaver}
            onChange={setDataSaver}
            labelledBy="pref-saver"
            describedBy="pref-saver-help"
            disabled={!mounted}
          />
        </li>
      </ul>
      {saveError && (
        <p role="alert" className="text-danger mt-2 px-1 text-sm">
          {saveError}
        </p>
      )}

      <SectionLabel>Job Space</SectionLabel>
      <ul className={`${card} ${divider}`}>
        <LinkRow href="/#how-it-works" icon={BookOpen} label="How it works" />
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
