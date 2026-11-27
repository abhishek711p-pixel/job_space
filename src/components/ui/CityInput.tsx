"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { MapPin } from "lucide-react";

type Props = {
  id: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
  placeholder?: string;
  className?: string;
};

const MAX_SHOWN = 50;

/**
 * A text box with city suggestions in the site's own menu style. It replaces the
 * browser's <datalist>, which can't be styled and opens a dark system list.
 */
export default function CityInput({
  id,
  name,
  value,
  onChange,
  options,
  placeholder,
  className = "",
}: Props) {
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  const matches = useMemo(() => {
    const q = value.trim().toLowerCase();
    const list = q ? options.filter((o) => o.toLowerCase().includes(q)) : options;
    // Hide the list once the box already holds exactly one of the options.
    if (list.length === 1 && list[0]?.toLowerCase() === q) return [];
    return list.slice(0, MAX_SHOWN);
  }, [options, value]);

  const shown = open && matches.length > 0;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  useEffect(() => {
    if (active < 0) return;
    listRef.current
      ?.querySelector<HTMLElement>(`[data-index="${active}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [active]);

  function choose(city: string) {
    onChange(city);
    setOpen(false);
    setActive(-1);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((i) => Math.min(matches.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter" && shown && active >= 0) {
      const city = matches[active];
      if (city) {
        e.preventDefault();
        choose(city);
      }
    } else if (e.key === "Escape" && shown) {
      e.preventDefault();
      setOpen(false);
    } else if (e.key === "Tab") {
      setOpen(false);
    }
  }

  return (
    <div ref={rootRef} className="relative">
      <input
        id={id}
        name={name}
        type="text"
        role="combobox"
        aria-expanded={shown}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={shown && active >= 0 ? `${listId}-${active}` : undefined}
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        autoComplete="off"
        className={className}
      />
      {shown && (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          aria-label="Cities"
          className="border-line bg-surface absolute top-full left-0 z-50 mt-3 max-h-72 w-full min-w-[14rem] overflow-y-auto overscroll-contain rounded-2xl border p-1.5 shadow-[0_12px_32px_-8px_rgb(0_0_0/0.18)]"
        >
          {matches.map((city, index) => (
            <li
              key={city}
              id={`${listId}-${index}`}
              data-index={index}
              role="option"
              aria-selected={index === active}
              // Keep focus in the box so the click lands before blur.
              onPointerDown={(e) => e.preventDefault()}
              onPointerEnter={() => setActive(index)}
              onClick={() => choose(city)}
              className={`text-fg/85 flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2.5 text-[15px] ${
                index === active ? "bg-canvas text-fg" : ""
              }`}
            >
              <MapPin size={15} className="text-subtle shrink-0" aria-hidden />
              <span className="truncate">{city}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
