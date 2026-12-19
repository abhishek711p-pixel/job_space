"use client";

import { useState, type ComponentProps } from "react";
import { Plus, Trash2 } from "lucide-react";

function formatPreviewValue(value: unknown): string {
  if (typeof value === "boolean") return value ? "Enabled" : "Disabled";
  if (value === null || value === undefined) return "Not set";
  if (typeof value === "string") return value.trim() || "(empty)";
  if (typeof value === "number") return String(value);
  return JSON.stringify(value);
}

export function CmsSectionCard({
  title,
  description,
  whereUsed,
  children,
}: {
  title: string;
  description?: string;
  whereUsed?: string[];
  children: React.ReactNode;
}) {
  return (
    <section className="border-line bg-surface rounded-lg border p-4 md:p-6">
      <div className="border-line flex flex-wrap items-start justify-between gap-3 border-b pb-4">
        <div className="min-w-0 flex-1">
          <h2 className="text-fg text-lg font-bold tracking-tight">{title}</h2>
          {description && <p className="text-subtle mt-1 text-sm leading-relaxed">{description}</p>}
        </div>
        {whereUsed && whereUsed.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {whereUsed.map((loc) => (
              <span
                key={loc}
                className="bg-canvas border-line text-subtle rounded-full border px-2.5 py-1 text-xs font-medium"
              >
                {loc}
              </span>
            ))}
          </div>
        )}
      </div>
      <div className="mt-5 space-y-5">{children}</div>
    </section>
  );
}

export function PublishedComparisonNote({
  publishedValue,
  draftValue,
}: {
  publishedValue: unknown;
  draftValue: unknown;
}) {
  const same = JSON.stringify(publishedValue) === JSON.stringify(draftValue);
  if (same) return null;
  return (
    <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs">
      <span className="bg-accent-soft text-accent rounded px-1.5 py-0.5 font-semibold">
        Draft change
      </span>
      <span className="text-subtle break-all">
        Published: <span className="text-fg font-medium">{formatPreviewValue(publishedValue)}</span>
      </span>
    </p>
  );
}

/** Keep the raw text while editing so clearing a number or typing a decimal works. */
export function CmsNumberInput({ value, onValueChange, min, max, ...props }: Omit<ComponentProps<"input">, "type" | "value" | "onChange" | "onBlur" | "onFocus"> & { value: string | number; onValueChange: (value: string) => void }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(String(value));
  const valid = (raw: string) => raw.trim() !== "" && Number.isFinite(Number(raw)) && (min === undefined || Number(raw) >= Number(min)) && (max === undefined || Number(raw) <= Number(max));
  return <input {...props} type="number" min={min} max={max} value={editing ? text : String(value)} onFocus={() => { setText(String(value)); setEditing(true); }} onChange={(event) => { const raw = event.target.value; setText(raw); if (valid(raw)) onValueChange(raw); }} onBlur={() => { setEditing(false); }} />;
}

export function CmsTextField({
  id,
  label,
  whereUsed,
  value,
  publishedValue,
  onChange,
  multiline = false,
  rows = 3,
  placeholder,
  type = "text",
  min,
  max,
  step,
  hint,
  error,
}: {
  id: string;
  label: string;
  whereUsed?: string;
  value: string | number;
  publishedValue?: unknown;
  onChange: (next: string) => void;
  multiline?: boolean;
  rows?: number;
  placeholder?: string;
  type?: "text" | "number" | "email";
  min?: number;
  max?: number;
  step?: number;
  hint?: string;
  error?: string;
}) {
  const dirty =
    publishedValue !== undefined && JSON.stringify(publishedValue) !== JSON.stringify(value);

  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-fg text-sm font-semibold">
          {label}
        </label>
        <div className="flex items-center gap-2">
          {dirty && (
            <span className="bg-accent-soft text-accent rounded-full px-2 py-0.5 text-[11px] font-semibold">
              Modified
            </span>
          )}
          {whereUsed && <span className="text-subtle text-xs">{whereUsed}</span>}
        </div>
      </div>

      {multiline ? (
        <textarea
          id={id}
          rows={rows}
          value={String(value)}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          className="ui-input mt-1.5 min-h-[76px] resize-y py-2.5 text-[14px] leading-relaxed"
        />
      ) : type === "number" ? (
        <CmsNumberInput id={id} min={min} max={max} step={step} value={value} placeholder={placeholder} onValueChange={onChange} className="ui-input mt-1.5 h-10 text-[14px]" />
      ) : (
        <input
          id={id}
          type={type}
          min={min}
          max={max}
          step={step}
          value={String(value)}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          className="ui-input mt-1.5 h-10 text-[14px]"
        />
      )}

      {hint && <p className="text-subtle mt-1 text-xs">{hint}</p>}
      {error && (
        <p role="alert" className="text-danger mt-1 text-xs font-medium">
          {error}
        </p>
      )}
      {publishedValue !== undefined && (
        <PublishedComparisonNote publishedValue={publishedValue} draftValue={value} />
      )}
    </div>
  );
}

export function CmsToggle({
  id,
  label,
  description,
  checked,
  publishedChecked,
  onChange,
}: {
  id: string;
  label: string;
  description?: string;
  checked: boolean;
  publishedChecked?: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <div className="border-line bg-canvas flex items-start justify-between gap-4 rounded-xl border p-3.5">
      <div className="min-w-0">
        <label htmlFor={id} className="text-fg block cursor-pointer text-sm font-semibold">
          {label}
        </label>
        {description && <p className="text-subtle mt-0.5 text-xs">{description}</p>}
        {publishedChecked !== undefined && publishedChecked !== checked && (
          <PublishedComparisonNote publishedValue={publishedChecked} draftValue={checked} />
        )}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
          checked ? "bg-accent" : "bg-line"
        }`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
            checked ? "translate-x-6" : "translate-x-1"
          }`}
        />
      </button>
    </div>
  );
}

export function CmsStringListEditor({
  label,
  whereUsed,
  items,
  publishedItems,
  onChange,
  addLabel = "Add item",
  placeholder = "Enter text",
  minItems = 1,
}: {
  label: string;
  whereUsed?: string;
  items: string[];
  publishedItems?: string[];
  onChange: (next: string[]) => void;
  addLabel?: string;
  placeholder?: string;
  minItems?: number;
}) {
  const dirty =
    publishedItems !== undefined && JSON.stringify(publishedItems) !== JSON.stringify(items);

  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-fg text-sm font-semibold">{label}</span>
        <div className="flex items-center gap-2">
          {dirty && (
            <span className="bg-accent-soft text-accent rounded-full px-2 py-0.5 text-[11px] font-semibold">
              Modified
            </span>
          )}
          {whereUsed && <span className="text-subtle text-xs">{whereUsed}</span>}
        </div>
      </div>

      <ul className="mt-2 space-y-2">
        {items.map((item, idx) => (
          <li key={idx} className="flex items-center gap-2">
            <input
              type="text"
              value={item}
              placeholder={placeholder}
              aria-label={`${label} ${idx + 1}`}
              onChange={(e) => {
                const next = [...items];
                next[idx] = e.target.value;
                onChange(next);
              }}
              className="ui-input h-10 flex-1 text-[14px]"
            />
            <button
              type="button"
              disabled={items.length <= minItems}
              onClick={() => onChange(items.filter((_, i) => i !== idx))}
              aria-label={`Remove ${label} ${idx + 1}`}
              className="border-line text-subtle hover:text-danger hover:border-danger/40 grid h-10 w-10 shrink-0 place-items-center rounded-xl border disabled:cursor-not-allowed disabled:opacity-35"
            >
              <Trash2 size={15} aria-hidden />
            </button>
          </li>
        ))}
      </ul>

      <button
        type="button"
        onClick={() => onChange([...items, ""])}
        className="border-line text-fg hover:bg-canvas mt-2.5 inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold"
      >
        <Plus size={14} aria-hidden />
        {addLabel}
      </button>
    </div>
  );
}
