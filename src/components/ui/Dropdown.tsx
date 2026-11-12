"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { menuHeight, placeMenu, type Placement } from "@/lib/popover";

export type DropdownOption = { value: string; label: string };

type Props = {
  value: string;
  onChange: (value: string) => void;
  options: DropdownOption[];
  /** Accessible name, for example "Sort by". */
  label: string;
  /** Adds a hidden input so the value is sent with a form. */
  name?: string;
  icon?: LucideIcon;
  iconClassName?: string;
  chevron?: "left" | "right" | "none";
  /** Which edge of the trigger the menu lines up with. */
  align?: "left" | "right";
  triggerClassName?: string;
  menuClassName?: string;
};

/**
 * Themed dropdown. Native <select> menus can't be styled (on Mac they open as a
 * dark system menu), so every dropdown users see goes through this instead.
 * Keyboard: arrows, Home/End, Enter/Space, Escape, and typing a letter to jump.
 */
export default function Dropdown({
  value,
  onChange,
  options,
  label,
  name,
  icon: Icon,
  iconClassName = "text-subtle",
  chevron = "right",
  align = "left",
  triggerClassName = "",
  menuClassName = "",
}: Props) {
  const id = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [placement, setPlacement] = useState<Placement>({ side: "down", maxHeight: 288 });

  const selectedIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );
  const selected = options[selectedIndex];

  useEffect(() => {
    if (!open) return;
    listRef.current?.focus({ preventScroll: true });
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    // Scroll only the menu itself. scrollIntoView would also scroll clipped
    // parents (like the hero) and shift the page under the menu.
    const list = listRef.current;
    const item = list?.querySelector<HTMLElement>(`[data-index="${active}"]`);
    if (!list || !item) return;
    if (item.offsetTop < list.scrollTop) list.scrollTop = item.offsetTop;
    else if (item.offsetTop + item.offsetHeight > list.scrollTop + list.clientHeight) {
      list.scrollTop = item.offsetTop + item.offsetHeight - list.clientHeight;
    }
  }, [open, active]);

  function openMenu() {
    const rect = buttonRef.current?.getBoundingClientRect();
    if (rect) setPlacement(placeMenu(rect, window.innerHeight, menuHeight(options.length)));
    setActive(selectedIndex);
    setOpen(true);
  }

  function close(focusButton = true) {
    setOpen(false);
    if (focusButton) buttonRef.current?.focus();
  }

  function choose(index: number) {
    const option = options[index];
    close();
    if (option && option.value !== value) onChange(option.value);
  }

  function onListKey(e: React.KeyboardEvent) {
    const last = options.length - 1;
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setActive((i) => Math.min(last, i + 1));
        break;
      case "ArrowUp":
        e.preventDefault();
        setActive((i) => Math.max(0, i - 1));
        break;
      case "Home":
        e.preventDefault();
        setActive(0);
        break;
      case "End":
        e.preventDefault();
        setActive(last);
        break;
      case "Enter":
      case " ":
        e.preventDefault();
        choose(active);
        break;
      case "Escape":
        e.preventDefault();
        close();
        break;
      case "Tab":
        close(false);
        break;
      default:
        if (e.key.length === 1 && /\S/.test(e.key)) {
          const key = e.key.toLowerCase();
          const start = (active + 1) % options.length;
          const order = [...options.slice(start), ...options.slice(0, start)];
          const hit = order.find((o) => o.label.toLowerCase().startsWith(key));
          if (hit) setActive(options.indexOf(hit));
        }
    }
  }

  const chevronIcon = (
    <ChevronDown
      size={16}
      aria-hidden
      className={`shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
    />
  );

  return (
    <div ref={rootRef} className="relative">
      {name && <input type="hidden" name={name} value={value} />}
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? `${id}-list` : undefined}
        aria-label={`${label}: ${selected?.label ?? ""}`}
        onClick={() => (open ? close() : openMenu())}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            openMenu();
          }
        }}
        className={`focus-visible:ring-accent-soft flex items-center gap-1.5 focus:outline-none focus-visible:ring-[3px] ${triggerClassName}`}
      >
        {chevron === "left" && chevronIcon}
        {Icon && <Icon size={16} aria-hidden className={`shrink-0 ${iconClassName}`} />}
        <span className="truncate">{selected?.label}</span>
        {chevron === "right" && chevronIcon}
      </button>

      {open && (
        <ul
          ref={listRef}
          id={`${id}-list`}
          role="listbox"
          tabIndex={-1}
          aria-label={label}
          aria-activedescendant={`${id}-opt-${active}`}
          onKeyDown={onListKey}
          style={{ maxHeight: placement.maxHeight }}
          className={`border-line bg-surface absolute z-50 min-w-[12rem] overflow-y-auto ${
            placement.side === "up" ? "bottom-full mb-2" : "top-full mt-2"
          } overscroll-contain rounded-2xl border p-1.5 shadow-[0_12px_32px_-8px_rgb(0_0_0/0.18)] focus:outline-none ${
            align === "right" ? "right-0" : "left-0"
          } ${menuClassName}`}
        >
          {options.map((option, index) => {
            const isSelected = option.value === value;
            return (
              <li
                key={option.value || "__empty"}
                id={`${id}-opt-${index}`}
                data-index={index}
                role="option"
                aria-selected={isSelected}
                onPointerEnter={() => setActive(index)}
                onClick={() => choose(index)}
                className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-[15px] ${
                  index === active ? "bg-canvas" : ""
                } ${isSelected ? "text-fg font-semibold" : "text-fg/85"}`}
              >
                <span className="truncate">{option.label}</span>
                {isSelected && <Check size={16} className="text-accent shrink-0" aria-hidden />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
