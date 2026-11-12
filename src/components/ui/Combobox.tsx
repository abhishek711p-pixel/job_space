"use client";

import { useId, useMemo, useRef, useState } from "react";
import { Check, Plus } from "lucide-react";
import { menuHeight, placeMenu, type Placement } from "@/lib/popover";

type Props = {
  id?: string;
  value: string;
  onChange: (text: string) => void;
  /** A suggestion was picked, or Enter was pressed on typed text. */
  onSelect?: (choice: string) => void;
  options: readonly string[];
  /** Options to leave out, for example skills already added. */
  exclude?: readonly string[];
  placeholder?: string;
  maxLength?: number;
  invalid?: boolean;
  describedBy?: string;
  className?: string;
  /** Label for the "keep what I typed" row. */
  addLabel?: (text: string) => string;
  autoFocus?: boolean;
  /** How many suggestions to show. */
  limit?: number;
};

function rank(options: readonly string[], query: string, exclude: Set<string>, limit: number) {
  const q = query.trim().toLowerCase();
  const usable = options.filter((o) => !exclude.has(o.toLowerCase()));
  if (!q) return usable.slice(0, limit);
  const starts: string[] = [];
  const wordStarts: string[] = [];
  const contains: string[] = [];
  for (const option of usable) {
    const lower = option.toLowerCase();
    if (lower.startsWith(q)) starts.push(option);
    else if (lower.split(/[\s/.-]+/).some((w) => w.startsWith(q))) wordStarts.push(option);
    else if (lower.includes(q)) contains.push(option);
  }
  return [...starts, ...wordStarts, ...contains].slice(0, limit);
}

/**
 * Text box with a themed suggestion list. People can pick a suggestion or keep
 * whatever they typed, so new values are always allowed. Browser autofill is off
 * so its own suggestion bubble doesn't cover the field.
 */
export default function Combobox({
  id,
  value,
  onChange,
  onSelect,
  options,
  exclude = [],
  placeholder,
  maxLength = 80,
  invalid = false,
  describedBy,
  className = "ui-input h-12 text-[16px]",
  addLabel = (text) => `Use "${text}"`,
  autoFocus,
  limit = 8,
}: Props) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const listId = `${inputId}-list`;
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [placement, setPlacement] = useState<Placement>({ side: "down", maxHeight: 288 });
  const [active, setActive] = useState(-1);

  const excluded = useMemo(() => new Set(exclude.map((e) => e.toLowerCase())), [exclude]);
  const matches = useMemo(
    () => rank(options, value, excluded, limit),
    [options, value, excluded, limit],
  );
  const typed = value.trim();
  const exact = options.some((o) => o.toLowerCase() === typed.toLowerCase());
  const showAdd = typed !== "" && !exact && !excluded.has(typed.toLowerCase());
  const rows = [
    ...matches.map((m) => ({ kind: "option" as const, text: m })),
    ...(showAdd ? [{ kind: "add" as const, text: typed }] : []),
  ];

  function choose(text: string) {
    onChange(text);
    onSelect?.(text);
    setOpen(false);
    setActive(-1);
  }

  function onKey(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((i) => Math.min(rows.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(-1, i - 1));
    } else if (e.key === "Enter") {
      const row = open && active >= 0 ? rows[active] : null;
      if (row) {
        e.preventDefault();
        choose(row.text);
      } else if (typed && onSelect) {
        e.preventDefault();
        choose(typed);
      }
    } else if (e.key === "Escape") {
      if (open) {
        e.preventDefault();
        setOpen(false);
      }
    }
  }

  const expanded = open && rows.length > 0;

  return (
    <div className="relative">
      <input
        ref={inputRef}
        id={inputId}
        role="combobox"
        aria-expanded={expanded}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={expanded && active >= 0 ? `${listId}-${active}` : undefined}
        aria-invalid={invalid ? true : undefined}
        aria-describedby={describedBy}
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        className={className}
        value={value}
        placeholder={placeholder}
        maxLength={maxLength}
        autoFocus={autoFocus}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onFocus={() => {
          const rect = inputRef.current?.getBoundingClientRect();
          if (rect) setPlacement(placeMenu(rect, window.innerHeight, menuHeight(limit + 1)));
          setOpen(true);
        }}
        onBlur={() => setOpen(false)}
        onKeyDown={onKey}
      />
      {expanded && (
        <ul
          id={listId}
          role="listbox"
          style={{ maxHeight: placement.maxHeight }}
          className={`border-line bg-surface absolute right-0 left-0 z-50 overflow-y-auto ${
            placement.side === "up" ? "bottom-full mb-2" : "top-full mt-2"
          } overscroll-contain rounded-2xl border p-1.5 shadow-[0_12px_32px_-8px_rgb(0_0_0/0.18)]`}
        >
          {rows.map((row, index) => {
            const selected =
              row.kind === "option" && row.text.toLowerCase() === typed.toLowerCase();
            return (
              <li
                key={`${row.kind}-${row.text}`}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={index === active}
                // Keep focus in the input so the list doesn't close before the click lands.
                onMouseDown={(e) => e.preventDefault()}
                onPointerEnter={() => setActive(index)}
                onClick={() => choose(row.text)}
                className={`flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2.5 text-[15px] ${
                  index === active ? "bg-canvas" : ""
                } ${row.kind === "add" ? "text-accent font-semibold" : "text-fg"}`}
              >
                {row.kind === "add" ? <Plus size={15} className="shrink-0" aria-hidden /> : null}
                <span className="flex-1 truncate">
                  {row.kind === "add" ? addLabel(row.text) : row.text}
                </span>
                {selected && <Check size={15} className="text-accent shrink-0" aria-hidden />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
