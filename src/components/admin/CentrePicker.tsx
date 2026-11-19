"use client";

import { useMemo, useState } from "react";
import Link from "@/components/ui/Link";
import { Search, X } from "lucide-react";
import Dropdown from "@/components/ui/Dropdown";
import { CENTRE_BRAND_LABELS, type Centre } from "@/lib/qualify/centres";

/**
 * Picks the PW centres where a job's offline Qualification round can be taken.
 * Sends one hidden centreIds input per pick (and centresField, so an empty pick
 * still counts as "none" rather than "unchanged").
 */
export default function CentrePicker({
  centres,
  initial,
  error,
}: {
  centres: Centre[];
  initial: string[];
  error?: string;
}) {
  const [picked, setPicked] = useState<Set<string>>(
    () => new Set(initial.filter((id) => centres.some((c) => c.id === id))),
  );
  const [q, setQ] = useState("");
  const [state, setState] = useState("");

  const states = useMemo(() => [...new Set(centres.map((c) => c.state))].sort(), [centres]);
  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    return centres.filter(
      (c) =>
        (!state || c.state === state) &&
        (!term ||
          [c.name, c.city, c.address, c.pincode ?? "", CENTRE_BRAND_LABELS[c.brand]].some((f) =>
            f.toLowerCase().includes(term),
          )),
    );
  }, [centres, q, state]);
  const pickedList = centres.filter((c) => picked.has(c.id));

  function toggle(id: string, on: boolean) {
    setPicked((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  if (centres.length === 0) {
    return (
      <p className="border-line bg-canvas text-subtle rounded-xl border p-4 text-sm">
        No centres yet.{" "}
        <Link href="/admin/centres" className="text-accent font-semibold">
          Add centres
        </Link>{" "}
        first, then come back to pick them.
      </p>
    );
  }

  return (
    <div>
      <input type="hidden" name="centresField" value="1" />
      {[...picked].map((id) => (
        <input key={id} type="hidden" name="centreIds" value={id} />
      ))}

      <p className="text-subtle text-sm">
        Required for Level 3 jobs. Optional for Level 1 and 2: with no centre picked, the round is
        online only.
      </p>

      {pickedList.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Picked centres">
          {pickedList.slice(0, 12).map((c) => (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => toggle(c.id, false)}
                className="bg-accent-soft text-fg hover:bg-danger-soft inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[13px]"
                aria-label={`Remove ${c.name}`}
              >
                {c.name}
                <X size={13} aria-hidden />
              </button>
            </li>
          ))}
          {pickedList.length > 12 && (
            <li className="text-subtle px-1 py-1 text-[13px]">and {pickedList.length - 12} more</li>
          )}
        </ul>
      )}

      <div className="mt-3 grid gap-2 sm:grid-cols-[minmax(0,1fr)_200px]">
        <label className="relative block">
          <span className="sr-only">Search centres</span>
          <Search
            size={16}
            className="text-subtle pointer-events-none absolute top-1/2 left-3 -translate-y-1/2"
            aria-hidden
          />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by name, city or pincode"
            className="ui-input pl-9"
          />
        </label>
        <Dropdown
          label="State"
          value={state}
          onChange={setState}
          options={[
            { value: "", label: "All states" },
            ...states.map((s) => ({ value: s, label: s })),
          ]}
          triggerClassName="ui-input w-full justify-between"
          menuClassName="w-full"
        />
      </div>

      <div className="text-subtle mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
        <span>
          <span className="text-fg font-semibold">{picked.size}</span> of {centres.length} picked
        </span>
        <button
          type="button"
          className="text-accent font-semibold"
          onClick={() => shown.forEach((c) => toggle(c.id, true))}
          disabled={shown.length === 0}
        >
          Pick all {shown.length === centres.length ? "" : "shown "}({shown.length})
        </button>
        {picked.size > 0 && (
          <button
            type="button"
            className="text-subtle font-semibold"
            onClick={() => setPicked(new Set())}
          >
            Clear
          </button>
        )}
      </div>

      <ul
        className={`border-line bg-surface divide-line mt-2 max-h-72 divide-y overflow-y-auto rounded-xl border ${error ? "border-danger" : ""}`}
        aria-label="Centres"
      >
        {shown.length === 0 ? (
          <li className="text-subtle p-4 text-sm">No centre matches.</li>
        ) : (
          shown.map((c) => (
            <li key={c.id} className="divide-line">
              <label className="hover:bg-canvas flex cursor-pointer items-start gap-3 px-3 py-2.5">
                <input
                  type="checkbox"
                  className="ui-checkbox mt-0.5"
                  checked={picked.has(c.id)}
                  onChange={(e) => toggle(c.id, e.target.checked)}
                />
                <span className="min-w-0">
                  <span className="text-fg block text-[14px] font-medium">{c.name}</span>
                  <span className="text-subtle block text-[13px]">
                    {CENTRE_BRAND_LABELS[c.brand]} · {c.city}, {c.state}
                  </span>
                </span>
              </label>
            </li>
          ))
        )}
      </ul>
      {error && (
        <p id="centreIds-error" className="text-danger mt-1.5 text-sm">
          {error}
        </p>
      )}
    </div>
  );
}
