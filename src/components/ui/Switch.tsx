"use client";

type Props = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** id of the visible label text, so screen readers announce it. */
  labelledBy: string;
  /** id of a line that explains the setting. */
  describedBy?: string;
  disabled?: boolean;
};

/** On/off switch. A real button with role="switch", so it works with keyboard and screen readers. */
export default function Switch({ checked, onChange, labelledBy, describedBy, disabled }: Props) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`focus-visible:ring-accent-soft relative h-8 w-[3.25rem] shrink-0 rounded-full transition-colors focus:outline-none focus-visible:ring-[3px] disabled:opacity-60 ${
        checked ? "bg-accent" : "bg-line"
      }`}
    >
      <span
        aria-hidden
        className={`absolute top-1 left-1 h-6 w-6 rounded-full bg-white shadow-[0_1px_3px_rgb(0_0_0/0.25)] transition-transform ${
          checked ? "translate-x-5" : ""
        }`}
      />
    </button>
  );
}
