"use client";

import { useRef } from "react";

type Props = {
  length: number;
  value: string;
  onChange: (value: string) => void;
  invalid?: boolean;
  disabled?: boolean;
  /** Called once every box is filled. */
  onComplete?: (value: string) => void;
  describedBy?: string;
};

/** Six boxes for a one-time code. Supports paste, backspace, arrows and SMS autofill. */
export default function OtpInput({
  length,
  value,
  onChange,
  invalid,
  disabled,
  onComplete,
  describedBy,
}: Props) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = Array.from({ length }, (_, i) => value[i] ?? "");

  function focus(index: number) {
    refs.current[Math.max(0, Math.min(length - 1, index))]?.focus();
  }

  function update(next: string) {
    const clean = next.replace(/\D/g, "").slice(0, length);
    onChange(clean);
    if (clean.length === length) onComplete?.(clean);
  }

  return (
    <div className="flex gap-2" role="group" aria-label="One-time code">
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(el) => {
            refs.current[index] = el;
          }}
          value={digit}
          disabled={disabled}
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete={index === 0 ? "one-time-code" : "off"}
          maxLength={index === 0 ? length : 1}
          aria-label={`Digit ${index + 1} of ${length}`}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          onFocus={(e) => e.currentTarget.select()}
          onChange={(e) => {
            const typed = e.target.value.replace(/\D/g, "");
            if (!typed) return;
            if (typed.length > 1) {
              // Paste or SMS autofill into one box fills the rest.
              update(value.slice(0, index) + typed);
              focus(index + typed.length);
              return;
            }
            const next = (value.slice(0, index) + typed + value.slice(index + 1)).slice(0, length);
            update(next);
            focus(index + 1);
          }}
          onKeyDown={(e) => {
            if (e.key === "Backspace") {
              e.preventDefault();
              if (digit) update(value.slice(0, index) + value.slice(index + 1));
              else if (index > 0) {
                update(value.slice(0, index - 1) + value.slice(index));
                focus(index - 1);
              }
            } else if (e.key === "ArrowLeft") {
              e.preventDefault();
              focus(index - 1);
            } else if (e.key === "ArrowRight") {
              e.preventDefault();
              focus(index + 1);
            }
          }}
          onPaste={(e) => {
            e.preventDefault();
            const pasted = e.clipboardData.getData("text").replace(/\D/g, "");
            if (pasted) {
              update(pasted);
              focus(pasted.length);
            }
          }}
          className={`bg-surface text-fg focus-visible:border-accent focus-visible:ring-accent-soft h-14 min-w-0 flex-1 rounded-xl border text-center text-[22px] font-semibold transition-colors focus:outline-none focus-visible:ring-[3px] disabled:opacity-60 ${
            invalid ? "border-danger" : "border-line"
          }`}
        />
      ))}
    </div>
  );
}
