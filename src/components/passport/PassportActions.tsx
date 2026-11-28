"use client";

import { useState } from "react";
import { Check, Share } from "lucide-react";

type Props = { name: string; sample?: boolean };

export default function PassportActions({ name, sample = false }: Props) {
  const [copied, setCopied] = useState(false);

  async function share() {
    const url = window.location.href.split("#")[0];
    const text = sample ? "See what a PW Job Passport looks like" : `${name}'s PW Job Passport`;
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: "PW Job Passport", text, url });
        return;
      } catch {
        return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this link", url);
    }
  }

  return (
    <button
      type="button"
      onClick={share}
      className="border-line bg-surface text-fg hover:bg-canvas mt-6 flex w-full items-center justify-center gap-2.5 rounded-2xl border py-4 text-[17px] font-semibold"
    >
      {copied ? <Check size={19} aria-hidden /> : <Share size={19} aria-hidden />}
      {copied ? "Link copied" : "Share passport"}
    </button>
  );
}
