import { ChevronDown } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { SelectHTMLAttributes } from "react";

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  /** Optional icon shown inside the control, on the left. */
  icon?: LucideIcon;
  iconClassName?: string;
  /** Hide the chevron for compact pills. */
  hideChevron?: boolean;
};

/** Themed select used everywhere. Styling lives in `.ui-select` in globals.css. */
export default function Select({
  icon: Icon,
  iconClassName = "text-subtle",
  hideChevron = false,
  className = "",
  children,
  ...props
}: SelectProps) {
  return (
    <div className="relative">
      {Icon && (
        <Icon
          size={16}
          aria-hidden
          className={`pointer-events-none absolute top-1/2 left-3.5 z-10 -translate-y-1/2 ${iconClassName}`}
        />
      )}
      <select
        {...props}
        className={`ui-select ${Icon ? "pl-10" : ""} ${hideChevron ? "pr-3.5" : ""} ${className}`}
      >
        {children}
      </select>
      {!hideChevron && (
        <ChevronDown
          size={16}
          aria-hidden
          className="text-subtle pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2"
        />
      )}
    </div>
  );
}
