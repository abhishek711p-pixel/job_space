"use client";

import { useState } from "react";
import { Check, ExternalLink, Link2, Smartphone } from "lucide-react";

type Props = { title: string; companyName: string };

function currentUrl(): string {
  return window.location.href.split("#")[0];
}

const buttonClass =
  "border-line bg-surface text-fg hover:bg-canvas flex items-center gap-2 rounded-xl border px-4 py-2.5 text-[15px] font-medium transition-colors";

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
    <div className="flex flex-wrap gap-2">
      <button type="button" onClick={copyLink} className={buttonClass}>
        {copied ? <Check size={18} aria-hidden /> : <Link2 size={18} aria-hidden />}
        {copied ? "Copied" : "Copy link"}
      </button>
      <button
        type="button"
        onClick={() =>
          openShare(`https://wa.me/?text=${encodeURIComponent(`${text} ${currentUrl()}`)}`)
        }
        className={buttonClass}
      >
        <Smartphone size={18} aria-hidden />
        WhatsApp
      </button>
      <button
        type="button"
        onClick={() =>
          openShare(
            `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(currentUrl())}`,
          )
        }
        className={buttonClass}
      >
        <ExternalLink size={18} aria-hidden />
        LinkedIn
      </button>
      <span role="status" className="sr-only">
        {copied ? "Link copied" : ""}
      </span>
    </div>
  );
}
