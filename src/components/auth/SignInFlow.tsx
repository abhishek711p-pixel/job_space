"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "@/components/ui/Link";
import { GoogleIcon } from "@/components/auth/BrandIcons";
import ApplySteps from "@/components/apply/ApplySteps";
import SignOutButton from "@/components/account/SignOutButton";
import DetailsForm from "@/components/auth/DetailsForm";
import { SYNC_FLAG } from "@/lib/saved-jobs";
import OtpInput from "@/components/auth/OtpInput";
import { sendCodeAction, verifyCodeAction } from "@/app/signin/actions";
import { compactNextQuery, SIGNED_IN_HOME } from "@/lib/auth/next-path";
import { formatPhone } from "@/lib/auth/phone";
import { OTP_LENGTH } from "@/lib/constants";

type Step = "phone" | "code" | "details";

type Props = {
  nextPath: string;
  applying: boolean;
  initialStep?: Step;
  verifiedEmail?: string | null;
  providers?: { google: boolean };
  notice?: string | null;
};

const primaryButton =
  "bg-fg text-canvas w-full rounded-2xl py-4 text-[17px] font-semibold transition-opacity disabled:opacity-60";

function OtherOptions({
  nextPath,
  providers,
}: {
  nextPath: string;
  providers: { google: boolean };
}) {
  const [notice, setNotice] = useState("");
  const button =
    "border-line bg-surface text-fg hover:bg-canvas flex items-center justify-center gap-2.5 rounded-2xl border py-3.5 text-[16px] font-semibold transition-colors";
  const options = [
    { id: "google" as const, label: "Google", icon: GoogleIcon },
  ];
  return (
    <>
      <div className="mt-10 flex items-center gap-4" aria-hidden>
        <span className="bg-line h-px flex-1" />
        <span className="text-muted text-sm">or continue with</span>
        <span className="bg-line h-px flex-1" />
      </div>
      <div className="mt-6 grid grid-cols-1">
        {options.map(({ id, label, icon: Icon }) =>
          providers[id] ? (
            <a
              key={id}
              href={`/api/auth/${id}/start${compactNextQuery(nextPath, SIGNED_IN_HOME)}`}
              className={button}
            >
              <Icon size={20} />
              {label}
            </a>
          ) : (
            <button
              key={id}
              type="button"
              className={button}
              onClick={() =>
                setNotice(`${label} sign in is coming soon. Use your mobile number for now.`)
              }
            >
              <Icon size={20} />
              {label}
            </button>
          ),
        )}
      </div>
      <p aria-live="polite" className="text-subtle mt-3 text-sm empty:hidden">
        {notice}
      </p>
      <p className="text-subtle mt-6 text-sm leading-relaxed">
        By continuing you agree to our{" "}
        <Link href="/terms" className="text-fg underline underline-offset-2">
          Terms
        </Link>{" "}
        and{" "}
        <Link href="/privacy" className="text-fg underline underline-offset-2">
          Privacy Policy
        </Link>
        .
      </p>
    </>
  );
}

export default function SignInFlow({
  nextPath,
  applying,
  initialStep = "phone",
  verifiedEmail,
  providers = { google: false },
  notice = null,
}: Props) {
  const router = useRouter();
  const [step, setStep] = useState<Step>(initialStep);
  const [typed, setTyped] = useState("");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [devCode, setDevCode] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [resendAt, setResendAt] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [pending, startTransition] = useTransition();

  // Whatever sign-in route follows (code or Google), the first page
  // after it should merge saved jobs, including one saved just before signing in.
  useEffect(() => {
    try {
      sessionStorage.removeItem(SYNC_FLAG);
    } catch {}
  }, []);

  useEffect(() => {
    if (step !== "code" || resendAt <= Date.now()) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [step, resendAt, now]);

  const resendIn = Math.max(0, Math.ceil((resendAt - now) / 1000));

  function finish() {
    try {
      sessionStorage.removeItem(SYNC_FLAG);
    } catch {}
    router.replace(`/welcome${compactNextQuery(nextPath, SIGNED_IN_HOME)}`);
  }

  function send(raw: string) {
    setError("");
    startTransition(async () => {
      const result = await sendCodeAction(raw);
      if (!result.ok) {
        setError(result.error);
        if (result.retryInSeconds && step === "code") {
          setResendAt(Date.now() + result.retryInSeconds * 1000);
          setNow(Date.now());
        }
        return;
      }
      setPhone(result.phone);
      setDevCode(result.devCode ?? null);
      setCode("");
      setResendAt(Date.now() + result.resendInSeconds * 1000);
      setNow(Date.now());
      setStep("code");
    });
  }

  function verify(value: string) {
    if (value.length !== OTP_LENGTH || pending) return;
    setError("");
    startTransition(async () => {
      const result = await verifyCodeAction(phone, value);
      if (!result.ok) {
        setError(result.error);
        setCode("");
        return;
      }
      if (result.needsDetails) setStep("details");
      else finish();
    });
  }

  const heading = {
    phone: applying ? "Sign in to apply" : "Sign in to Job Space",
    code: "Check your messages",
    details: "Nice to meet you",
  }[step];

  const subheading = {
    phone: "New or returning, it's the same step. We'll text you a 6-digit code.",
    code: "Enter the 6-digit code. It expires in 10 minutes.",
    details: "Two quick details and your account is ready. About 20 seconds.",
  }[step];

  return (
    <div className="pt-4">
      {applying && <ApplySteps current={1} />}

      {notice && (
        <p
          role="alert"
          className="border-danger/30 bg-danger-soft text-fg mt-6 rounded-xl border px-4 py-3 text-[15px]"
        >
          {notice}
        </p>
      )}

      <h1
        className={`text-fg text-[32px] leading-tight font-bold tracking-tight ${applying ? "mt-8" : "mt-4"}`}
      >
        {heading}
      </h1>
      <p className="text-subtle mt-2 text-[17px] leading-relaxed">{subheading}</p>

      {step === "phone" && (
        <>
          <form
            className="mt-8"
            onSubmit={(e) => {
              e.preventDefault();
              send(typed);
            }}
            noValidate
          >
            <label htmlFor="signin-phone" className="text-fg block text-[15px] font-semibold">
              Mobile number
            </label>
            <div
              className={`bg-surface focus-within:border-accent focus-within:ring-accent-soft mt-2 flex items-stretch overflow-hidden rounded-2xl border transition-[border-color,box-shadow] focus-within:ring-[3px] ${
                error ? "border-danger" : "border-line"
              }`}
            >
              <span className="border-line text-subtle flex items-center border-r px-4 text-[17px]">
                +91
              </span>
              <input
                id="signin-phone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                placeholder="98765 43210"
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? "signin-error" : undefined}
                className="text-fg placeholder:text-muted min-w-0 flex-1 bg-transparent px-4 py-4 text-[17px] tracking-wide focus:outline-none"
              />
            </div>
            <p id="signin-error" role="alert" className="text-danger mt-2 text-sm empty:hidden">
              {error}
            </p>
            <button type="submit" disabled={pending} className={`${primaryButton} mt-5`}>
              {pending ? "Sending…" : "Send code"}
            </button>
          </form>
          <OtherOptions nextPath={nextPath} providers={providers} />
        </>
      )}

      {step === "code" && (
        <>
          <form
            className="mt-8"
            onSubmit={(e) => {
              e.preventDefault();
              verify(code);
            }}
          >
            <p className="text-fg text-[15px] font-semibold">Code sent to {formatPhone(phone)}</p>
            <div className="mt-3">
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
                describedBy="code-help"
              />
            </div>
            <div id="code-help" className="mt-2 text-sm">
              <p role="alert" className="text-danger empty:hidden">
                {error}
              </p>
              {devCode && (
                <p className="text-subtle">
                  Dev mode: no SMS is sent yet. Your code is{" "}
                  <span className="text-fg font-semibold tracking-wider">{devCode}</span>.{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setCode(devCode);
                      verify(devCode);
                    }}
                    className="text-fg underline underline-offset-2"
                  >
                    Fill it for me
                  </button>
                </p>
              )}
            </div>
            <button
              type="submit"
              disabled={pending || code.length !== OTP_LENGTH}
              className={`${primaryButton} mt-5`}
            >
              {pending ? "Checking…" : "Verify"}
            </button>
          </form>
          <div className="mt-4 flex items-center justify-between text-[16px]">
            <button
              type="button"
              onClick={() => {
                setStep("phone");
                setCode("");
                setError("");
              }}
              className="text-fg underline underline-offset-4"
            >
              Change number
            </button>
            {resendIn > 0 ? (
              <span className="text-subtle tabular-nums">
                Resend in 0:{String(resendIn).padStart(2, "0")}
              </span>
            ) : (
              <button
                type="button"
                disabled={pending}
                onClick={() => send(phone)}
                className="text-fg font-medium underline underline-offset-4"
              >
                Resend code
              </button>
            )}
          </div>
          <OtherOptions nextPath={nextPath} providers={providers} />
        </>
      )}

      {step === "details" && (
        <div className="mt-8">
          <DetailsForm initial={verifiedEmail ? { email: verifiedEmail } : undefined} verifiedEmail={verifiedEmail} submitLabel="Create account" onSaved={finish} />
          <SignOutButton className="text-subtle mx-auto mt-5 block text-sm font-semibold underline">Sign out</SignOutButton>
          {providers.google && !verifiedEmail && <OtherOptions nextPath={nextPath} providers={providers} />}
        </div>
      )}
    </div>
  );
}
