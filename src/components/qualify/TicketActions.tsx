"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarPlus, Check, Copy, Mail } from "lucide-react";
import {
  addToCalendarAction,
  cancelBookingAction,
  emailTestLinkAction,
} from "@/app/qualify/actions";

/** Adds the round to the calendar of the email the learner signed up with. */
export function AddToCalendarButton({
  passCode,
  className,
}: {
  passCode: string;
  className: string;
}) {
  const [pending, startTransition] = useTransition();
  const [note, setNote] = useState("");
  return (
    <span className="flex flex-col">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const result = await addToCalendarAction(passCode);
            setNote(
              result.ok
                ? `Added to the calendar of ${result.to}. If it isn't there in a minute, open the invite in that inbox.`
                : result.error,
            );
          })
        }
        className={`${className} disabled:opacity-60`}
      >
        <CalendarPlus size={17} aria-hidden />
        {pending ? "Adding…" : "Add to calendar"}
      </button>
      {note && (
        <span role="status" className="text-subtle mt-1.5 text-sm [overflow-wrap:anywhere]">
          {note}
        </span>
      )}
    </span>
  );
}

export function EmailLinkButton({
  passCode,
  label = "Email me the link",
}: {
  passCode: string;
  label?: string;
}) {
  const [pending, startTransition] = useTransition();
  const [note, setNote] = useState("");
  return (
    <span className="inline-flex flex-col">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const result = await emailTestLinkAction(passCode);
            setNote(result.ok ? `Sent to ${result.to}` : result.error);
          })
        }
        className="border-line text-fg hover:bg-canvas inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-[15px] font-semibold disabled:opacity-60"
      >
        <Mail size={16} aria-hidden />
        {pending ? "Sending…" : label}
      </button>
      {note && (
        <span role="status" className="text-subtle mt-1.5 text-sm">
          {note}
        </span>
      )}
    </span>
  );
}

export function CopyLinkButton({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(url);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        } catch {}
      }}
      className="border-line text-fg hover:bg-canvas inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-[15px] font-semibold"
    >
      {copied ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />}
      {copied ? "Copied" : "Copy link"}
    </button>
  );
}

export function CancelBookingButton({ passCode }: { passCode: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="text-subtle hover:text-danger text-[15px] font-medium underline underline-offset-4"
      >
        Cancel this booking
      </button>
    );
  }
  return (
    <div className="border-line bg-surface rounded-2xl border p-4 text-left">
      <p className="text-fg text-[15px] font-semibold">Cancel this booking?</p>
      <p className="text-subtle mt-1 text-sm">
        The slot goes back to others. You can book a new time straight away.
      </p>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={() => setConfirming(false)}
          className="border-line text-fg h-10 flex-1 rounded-xl border text-[15px] font-semibold"
        >
          Keep it
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              await cancelBookingAction(passCode);
              router.refresh();
            })
          }
          className="bg-danger h-10 flex-1 rounded-xl text-[15px] font-semibold text-white disabled:opacity-60"
        >
          {pending ? "Cancelling…" : "Yes, cancel"}
        </button>
      </div>
    </div>
  );
}
