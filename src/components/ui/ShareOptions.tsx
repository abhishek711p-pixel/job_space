"use client";

import { useState } from "react";
import { Check, Link2, Mail } from "lucide-react";
import { LinkedInIcon, WhatsAppIcon } from "@/components/auth/BrandIcons";
import { copyText, shareLinks } from "@/lib/share";

type Props = {
  /** A path on this site ("/jobs/abc") or a full address. */
  href: string;
  text: string;
  /** Called after an option is used, to close the menu around it. */
  onDone?: () => void;
  className?: string;
};

const button =
  "border-line bg-surface text-fg hover:bg-canvas grid h-11 w-11 place-items-center rounded-xl border transition-colors";

/** Copy link, WhatsApp, LinkedIn and Email as one row of icons. */
export default function ShareOptions({ href, text, onDone, className = "" }: Props) {
  const [copied, setCopied] = useState(false);

  const url = () => new URL(href, window.location.origin).toString();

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

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <button
        type="button"
        onClick={copy}
        aria-label={copied ? "Link copied" : "Copy link"}
        title={copied ? "Link copied" : "Copy link"}
        className={button}
      >
        {copied ? (
          <Check size={18} className="text-success" aria-hidden />
        ) : (
          <Link2 size={18} aria-hidden />
        )}
      </button>
      <button
        type="button"
        onClick={() => open("whatsapp")}
        aria-label="Share on WhatsApp"
        title="WhatsApp"
        className={button}
      >
        <WhatsAppIcon size={19} />
      </button>
      <button
        type="button"
        onClick={() => open("linkedin")}
        aria-label="Share on LinkedIn"
        title="LinkedIn"
        className={button}
      >
        <LinkedInIcon size={18} />
      </button>
      <button
        type="button"
        onClick={() => open("email")}
        aria-label="Share by email"
        title="Email"
        className={button}
      >
        <Mail size={18} aria-hidden />
      </button>
      <span role="status" className="sr-only">
        {copied ? "Link copied" : ""}
      </span>
    </div>
  );
}
