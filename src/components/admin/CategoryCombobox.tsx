"use client";

import { useId, useRef, useState } from "react";
import { Check, ChevronDown, Plus } from "lucide-react";
import { cleanCategoryName, findCategoryByName } from "@/lib/admin/category";

type Category = { slug: string; name: string };

type Props = {
  /** id of the visible input, so the field label points at it. */
  id: string;
  categories: Category[];
  initialSlug?: string;
  initialNewName?: string;
  invalid?: boolean;
  describedBy?: string;
};

type Option = { kind: "existing"; category: Category } | { kind: "new"; name: string };

/**
 * Type to search categories. When nothing matches, the typed name is offered as a
 * new category; it is created when the job is saved.
 */
export default function CategoryCombobox({
  id,
  categories,
  initialSlug,
  initialNewName,
  invalid,
  describedBy,
}: Props) {
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState(
    () => categories.find((c) => c.slug === initialSlug)?.name ?? initialNewName ?? "",
  );
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  const typed = cleanCategoryName(query);
  const exact = findCategoryByName(categories, typed);
  const newName = !exact && typed ? typed : "";

  const filtered =
    typed && !exact
      ? categories.filter((c) => c.name.toLowerCase().includes(typed.toLowerCase()))
      : categories;
  const options: Option[] = [
    ...filtered.map((category) => ({ kind: "existing" as const, category })),
    ...(newName ? [{ kind: "new" as const, name: newName }] : []),
  ];

  function choose(option: Option | undefined) {
    if (!option) return;
    setQuery(option.kind === "existing" ? option.category.name : option.name);
    setOpen(false);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) setOpen(true);
      setActive((i) => Math.min(options.length - 1, open ? i + 1 : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter" && open) {
      e.preventDefault(); // don't submit the job form
      choose(options[active]);
    } else if (e.key === "Escape" && open) {
      e.preventDefault();
      setOpen(false);
    }
  }

  return (
    <div className="relative">
      <input type="hidden" name="categorySlug" value={exact?.slug ?? ""} />
      <input type="hidden" name="newCategoryName" value={newName} />

      <div className="relative">
        <input
          ref={inputRef}
          id={id}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && options[active] ? `${listId}-${active}` : undefined}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          autoComplete="off"
          value={query}
          placeholder="Search or add a category"
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            setActive(0);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={onKeyDown}
          className="ui-input pr-10"
        />
        <ChevronDown
          size={16}
          aria-hidden
          className={`text-subtle pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </div>

      {open && options.length > 0 && (
        <ul
          id={listId}
          role="listbox"
          className="border-line bg-surface absolute z-50 mt-2 max-h-72 w-full overflow-y-auto overscroll-contain rounded-2xl border p-1.5 shadow-[0_12px_32px_-8px_rgb(0_0_0/0.18)]"
        >
          {options.map((option, index) => {
            const selected = option.kind === "existing" && option.category.slug === exact?.slug;
            return (
              <li
                key={option.kind === "existing" ? option.category.slug : "__new"}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={selected}
                // Keep focus in the input so the list doesn't close before the click lands.
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(option)}
                onPointerEnter={() => setActive(index)}
                className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-[15px] ${
                  index === active ? "bg-canvas" : ""
                } ${option.kind === "new" ? "text-accent border-line mt-1 border-t font-semibold" : "text-fg"}`}
              >
                {option.kind === "existing" ? (
                  <>
                    <span className="truncate">{option.category.name}</span>
                    {selected && <Check size={16} className="text-accent shrink-0" aria-hidden />}
                  </>
                ) : (
                  <span className="flex min-w-0 items-center gap-2">
                    <Plus size={16} className="shrink-0" aria-hidden />
                    <span className="truncate">
                      Add &ldquo;{option.name}&rdquo; as a new category
                    </span>
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {newName && !open && (
        <p className="text-accent mt-1.5 text-xs font-medium">
          &ldquo;{newName}&rdquo; will be added as a new category when you save.
        </p>
      )}
    </div>
  );
}
