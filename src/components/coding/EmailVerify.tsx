"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { BadgeCheck } from "lucide-react";
import OtpInput from "@/components/auth/OtpInput";
import { sendEmailCodeAction, verifyEmailCodeAction } from "@/app/profile/coding/actions";
import { OTP_LENGTH } from "@/lib/auth/token";

type Props = { email: string | null; verified: boolean };

/** LineupX finds a student by email, so it has to be one we know is theirs. */
export default function EmailVerify({ email, verified }: Props) {
  const router = useRouter();
  const [editing, setEditing] = useState(!verified);
  const [value, setValue] = useState(email ?? "");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [devCode, setDevCode] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  if (verified && !editing) {
    return (
      <div className="bg-success-soft flex items-center gap-3 rounded-2xl p-4">
        <BadgeCheck size={20} className="text-success shrink-0" aria-hidden />
        <p className="text-fg min-w-0 flex-1 text-[15px]">
          LineupX finds you by <span className="font-semibold break-all">{email}</span>
        </p>
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="text-fg shrink-0 text-sm underline underline-offset-2"
        >
          Change
        </button>
      </div>
    );
  }

  function send() {
    setError("");
    startTransition(async () => {
      const r = await sendEmailCodeAction(value);
      if (!r.ok) return setError(r.error);
      setSentTo(value.trim().toLowerCase());
      setDevCode(r.devCode ?? null);
      setCode("");
    });
  }

  function verify(c: string) {
    if (!sentTo || c.length !== OTP_LENGTH) return;
    setError("");
    startTransition(async () => {
      const r = await verifyEmailCodeAction(sentTo, c);
      if (!r.ok) {
        setError(r.error);
        setCode("");
        return;
      }
      setEditing(false);
      setSentTo(null);
      router.refresh();
    });
  }

  return (
    <div className="border-line bg-surface rounded-2xl border p-4">
      <p className="text-fg text-[16px] font-semibold">Verify the email you use on LineupX</p>
      <p className="text-subtle mt-1 text-[14px] leading-relaxed">
        LineupX matches you by email. We send a code first, so nobody can change another
        student&apos;s profile.
      </p>
      {!sentTo ? (
        <form
          className="mt-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
        >
          <label htmlFor="lx-email" className="sr-only">
            Email
          </label>
          <input
            id="lx-email"
            type="email"
            inputMode="email"
            autoComplete="email"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="you@example.com"
            className="ui-input min-w-0 flex-1"
          />
          <button
            type="submit"
            disabled={pending}
            className="bg-fg text-canvas shrink-0 rounded-xl px-4 text-[15px] font-semibold disabled:opacity-60"
          >
            {pending ? "Sending…" : "Send code"}
          </button>
        </form>
      ) : (
        <div className="mt-3">
          <p className="text-fg text-[14px] font-semibold">Code sent to {sentTo}</p>
          <div className="mt-2">
            <OtpInput
              length={OTP_LENGTH}
              value={code}
              onChange={(v) => {
                setCode(v);
                if (error) setError("");
              }}
              onComplete={verify}
              invalid={Boolean(error)}
              disabled={pending}
              describedBy="lx-code-help"
            />
          </div>
          <div id="lx-code-help" className="mt-2 text-sm">
            {devCode && (
              <p className="text-subtle">
                Dev mode: the email isn&apos;t sent. Your code is{" "}
                <button
                  type="button"
                  onClick={() => {
                    setCode(devCode);
                    verify(devCode);
                  }}
                  className="text-fg font-semibold tracking-wider underline"
                >
                  {devCode}
                </button>
                .
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => setSentTo(null)}
            className="text-fg mt-2 text-sm underline underline-offset-2"
          >
            Use another email
          </button>
        </div>
      )}
      <p role="alert" className="text-danger mt-2 text-sm empty:hidden">
        {error}
      </p>
    </div>
  );
}
