"use client";

import { useEffect, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Loader2, Search, X } from "lucide-react";

export default function DebouncedSearchInput({
  param = "search",
  initialValue = "",
  placeholder = "Search...",
  label = "Search",
  className = "",
}: {
  param?: string;
  initialValue?: string;
  placeholder?: string;
  label?: string;
  className?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [value, setValue] = useState(initialValue);
  const [syncedInitial, setSyncedInitial] = useState(initialValue);
  const [pending, startTransition] = useTransition();

  if (initialValue !== syncedInitial) {
    setSyncedInitial(initialValue);
    setValue(initialValue);
  }

  useEffect(() => {
    const trimmed = value.trim();
    const current = (searchParams.get(param) ?? "").trim();
    if (trimmed === current) return;

    const timer = setTimeout(() => {
      const next = new URLSearchParams(searchParams.toString());
      if (trimmed) next.set(param, trimmed);
      else next.delete(param);
      next.delete("cursor");
      next.delete("dir");
      next.delete("page");
      next.delete("saved");
      const qs = next.toString();
      startTransition(() => {
        router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
      });
    }, 300);

    return () => clearTimeout(timer);
  }, [value, param, pathname, router, searchParams]);

  return (
    <div className={`relative min-w-0 ${className}`}>
      <Search
        size={16}
        className="text-subtle pointer-events-none absolute top-1/2 left-3.5 z-10 -translate-y-1/2"
        aria-hidden
      />
      <label htmlFor={`admin-search-${param}`} className="sr-only">
        {label}
      </label>
      <input
        id={`admin-search-${param}`}
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={placeholder}
        className="ui-input h-10 pr-9 pl-9 text-sm"
      />
      {pending ? (
        <Loader2
          size={15}
          className="text-subtle pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 animate-spin"
          aria-hidden
        />
      ) : (
        value && (
          <button
            type="button"
            aria-label={`Clear ${label}`}
            onClick={() => setValue("")}
            className="text-subtle hover:text-fg absolute top-1/2 right-2.5 -translate-y-1/2"
          >
            <X size={15} />
          </button>
        )
      )}
    </div>
  );
}
