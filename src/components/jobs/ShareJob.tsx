"use client";

import { useState } from "react";
import { Check, Link2 } from "lucide-react";
import { LinkedInIcon, ThreadsIcon, WhatsAppIcon } from "@/components/auth/BrandIcons";

type Props = { title: string; companyName: string };

function currentUrl(): string {
  return window.location.href.split("#")[0];
}

const buttonClass =
  "border-line bg-surface text-fg hover:bg-canvas flex h-11 items-center justify-center gap-2 rounded-xl border px-3 text-[15px] font-medium transition-colors sm:h-auto sm:px-4 sm:py-2.5";

export default function ShareJob({ title, companyName }: Props) {
  const [copied, setCopied] = useState(false);
  const text = `${title} at ${companyName} on Job Space`;

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(currentUrl());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this link", currentUrl());
    }
  }

  function openShare(url: string) {
    window.open(url, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="grid grid-cols-4 gap-2.5 sm:flex sm:flex-wrap sm:gap-2">
      <button
        type="button"
        onClick={copyLink}
        aria-label={copied ? "Copied" : "Copy link"}
        title={copied ? "Copied" : "Copy link"}
        className={buttonClass}
      >
        {copied ? <Check size={18} aria-hidden /> : <Link2 size={18} aria-hidden />}
        <span className="sr-only sm:not-sr-only">{copied ? "Copied" : "Copy link"}</span>
      </button>
      <button
        type="button"
        onClick={() =>
          openShare(`https://wa.me/?text=${encodeURIComponent(`${text} ${currentUrl()}`)}`)
        }
        aria-label="Share on WhatsApp"
        title="WhatsApp"
        className={buttonClass}
      >
        <WhatsAppIcon />
        <span className="sr-only sm:not-sr-only">WhatsApp</span>
      </button>
      <button
        type="button"
        onClick={() =>
          openShare(
            `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(currentUrl())}`,
          )
        }
        aria-label="Share on LinkedIn"
        title="LinkedIn"
        className={buttonClass}
      >
        <LinkedInIcon />
        <span className="sr-only sm:not-sr-only">LinkedIn</span>
      </button>
      <button
        type="button"
        onClick={() =>
          openShare(
            `https://www.threads.net/intent/post?text=${encodeURIComponent(`${text} ${currentUrl()}`)}`,
          )
        }
        aria-label="Share on Threads"
        title="Threads"
        className={buttonClass}
      >
        <ThreadsIcon />
        <span className="sr-only sm:not-sr-only">Threads</span>
      </button>
      <span role="status" className="sr-only">
        {copied ? "Link copied" : ""}
      </span>
    </div>
  );
}
