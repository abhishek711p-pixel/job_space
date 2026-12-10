"use client";

import { useEffect, useState } from "react";
import { Check, Link2, Mail, Share } from "lucide-react";
import { LinkedInIcon, WhatsAppIcon } from "@/components/auth/BrandIcons";
import { copyText, shareLinks } from "@/lib/share";

type Props = {
  /** A path on this site ("/jobs/abc") or a full address. */
  href: string;
  title: string;
  text: string;
  /** "menu": rows in a dropdown. "grid": buttons side by side. */
  look?: "menu" | "grid";
  /** Called after an option is used, to close the menu around it. */
  onDone?: () => void;
};

const LOOK = {
  menu: "text-fg hover:bg-canvas flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-[15px]",
  grid: "border-line bg-surface text-fg hover:bg-canvas flex h-11 items-center justify-center gap-2 rounded-xl border px-3 text-[15px] font-medium transition-colors",
} as const;

/** Copy link, WhatsApp, LinkedIn, Email, and the device's own share sheet where it has one. */
export default function ShareOptions({ href, title, text, look = "menu", onDone }: Props) {
  const [copied, setCopied] = useState(false);
  const [nativeShare, setNativeShare] = useState(false);

  useEffect(() => {
    // Only known after mount: the server cannot tell whether the browser has a share sheet.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNativeShare(typeof navigator.share === "function");
  }, []);

  const url = () => new URL(href, window.location.origin).toString();
  const item = LOOK[look];

  async function copy() {
    const ok = await copyText(url());
    if (!ok) {
      window.prompt("Copy this link", url());
      onDone?.();
      return;
    }
    setCopied(true);
    setTimeout(() => {
      setCopied(false);
      onDone?.();
    }, 1200);
  }

  function open(to: "whatsapp" | "linkedin" | "email") {
    const link = shareLinks(url(), text)[to];
    if (to === "email") window.location.href = link;
    else window.open(link, "_blank", "noopener,noreferrer");
    onDone?.();
  }

  async function more() {
    try {
      await navigator.share({ title, text, url: url() });
      onDone?.();
    } catch (err) {
      // Closing the sheet is not a failure; anything else falls back to copying.
      if ((err as Error)?.name !== "AbortError") await copy();
    }
  }

  return (
    <>
      <button
        type="button"
        role={look === "menu" ? "menuitem" : undefined}
        onClick={copy}
        className={item}
      >
        {copied ? <Check size={16} aria-hidden /> : <Link2 size={16} aria-hidden />}
        {copied ? "Link copied" : "Copy link"}
      </button>
      <button
        type="button"
        role={look === "menu" ? "menuitem" : undefined}
        onClick={() => open("whatsapp")}
        className={item}
      >
        <WhatsAppIcon size={16} />
        WhatsApp
      </button>
      <button
        type="button"
        role={look === "menu" ? "menuitem" : undefined}
        onClick={() => open("linkedin")}
        className={item}
      >
        <LinkedInIcon size={16} />
        LinkedIn
      </button>
      <button
        type="button"
        role={look === "menu" ? "menuitem" : undefined}
        onClick={() => open("email")}
        className={item}
      >
        <Mail size={16} aria-hidden />
        Email
      </button>
      {nativeShare && (
        <button
          type="button"
          role={look === "menu" ? "menuitem" : undefined}
          onClick={more}
          className={item}
        >
          <Share size={16} aria-hidden />
          More options
        </button>
      )}
      <span role="status" className="sr-only">
        {copied ? "Link copied" : ""}
      </span>
    </>
  );
}
