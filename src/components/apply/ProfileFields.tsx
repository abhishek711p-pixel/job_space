"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import Combobox from "@/components/ui/Combobox";
import Dropdown from "@/components/ui/Dropdown";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function yearOptions(from: number, to: number) {
  const out = [];
  for (let y = to; y >= from; y--) out.push({ value: String(y), label: String(y) });
  return out;
}

export const fieldLabel = "text-fg block text-[15px] font-semibold";
export const inputClass = "ui-input mt-2 h-12 text-[16px]";
export const dropdownTrigger = "ui-input mt-2 h-12 w-full justify-between text-[16px]";

export function FieldError({ id, message }: { id?: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="text-danger mt-1.5 text-sm">
      {message}
    </p>
  );
}

export function MonthField({
  label,
  value,
  onChange,
  error,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
}) {
  const [y = "", m = ""] = value ? value.split("-") : [];
  const now = new Date().getFullYear();
  const set = (year: string, month: string) => onChange(year && month ? `${year}-${month}` : "");
  const [pending, setPending] = useState({ year: y, month: m });
  const year = y || pending.year;
  const month = m || pending.month;

  return (
    <fieldset>
      <legend className={fieldLabel}>{label}</legend>
      <div className="grid grid-cols-2 gap-2">
        <Dropdown
          label={`${label} month`}
          value={month}
          onChange={(next) => {
            setPending((p) => ({ ...p, month: next }));
            set(year, next);
          }}
          options={[
            { value: "", label: "Month" },
            ...MONTHS.map((name, i) => ({ value: String(i + 1).padStart(2, "0"), label: name })),
          ]}
          triggerClassName={`${dropdownTrigger} ${month ? "" : "text-subtle"}`}
          menuClassName="w-full"
        />
        <Dropdown
          label={`${label} year`}
          value={year}
          onChange={(next) => {
            setPending((p) => ({ ...p, year: next }));
            set(next, month);
          }}
          options={[{ value: "", label: "Year" }, ...yearOptions(now - 30, now + 1)]}
          triggerClassName={`${dropdownTrigger} ${year ? "" : "text-subtle"}`}
          menuClassName="w-full"
        />
      </div>
      <FieldError message={error} />
    </fieldset>
  );
}

export function ChipGroup<T extends string>({
  label,
  options,
  value,
  onChange,
  error,
  hint,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T[];
  onChange: (value: T[]) => void;
  error?: string;
  hint?: string;
}) {
  return (
    <fieldset>
      <legend className={fieldLabel}>{label}</legend>
      {hint && <p className="text-subtle mt-0.5 text-sm">{hint}</p>}
      <div className="mt-2.5 flex flex-wrap gap-2">
        {options.map((option) => {
          const on = value.includes(option.value);
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={on}
              onClick={() => onChange([option.value])}
              data-value={option.value}
              className={`h-10 rounded-full border px-4 text-[15px] font-medium transition-colors ${
                on
                  ? "border-fg bg-fg text-canvas"
                  : "border-line bg-surface text-fg hover:bg-canvas"
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
      <FieldError message={error} />
    </fieldset>
  );
}

export function MultiChipGroup<T extends string>({
  label,
  options,
  value,
  onChange,
  hint,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T[];
  onChange: (value: T[]) => void;
  hint?: string;
}) {
  return (
    <fieldset>
      <legend className={fieldLabel}>{label}</legend>
      {hint && <p className="text-subtle mt-0.5 text-sm">{hint}</p>}
      <div className="mt-2.5 flex flex-wrap gap-2">
        {options.map((option) => {
          const on = value.includes(option.value);
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={on}
              onClick={() =>
                onChange(on ? value.filter((v) => v !== option.value) : [...value, option.value])
              }
              className={`h-10 rounded-full border px-4 text-[15px] font-medium transition-colors ${
                on
                  ? "border-fg bg-fg text-canvas"
                  : "border-line bg-surface text-fg hover:bg-canvas"
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/** Target roles as chips: Enter or Add puts one in, up to `max`. */
export function RolesField({
  id,
  roles,
  onAdd,
  onRemove,
  options,
  max,
  error,
}: {
  id: string;
  roles: string[];
  onAdd: (role: string) => void;
  onRemove: (role: string) => void;
  options: readonly string[];
  max: number;
  error?: string;
}) {
  const [text, setText] = useState("");
  const full = roles.length >= max;

  function add(raw: string) {
    if (raw.trim()) onAdd(raw);
    setText("");
  }

  return (
    <div>
      {roles.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-2" aria-label="Your target roles">
          {roles.map((role) => (
            <li
              key={role}
              className="border-line bg-surface text-fg flex h-9 max-w-full min-w-0 items-center gap-0.5 rounded-full border pr-1 pl-3.5 text-[15px] font-medium"
            >
              <span className="truncate">{role}</span>
              <button
                type="button"
                onClick={() => onRemove(role)}
                aria-label={`Remove ${role}`}
                className="text-subtle hover:bg-canvas hover:text-fg grid h-7 w-7 shrink-0 place-items-center rounded-full"
              >
                <X size={14} aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
      {full ? (
        <p className="text-subtle mt-3 text-sm">
          You have {max} roles, the most you can add. Remove one to add another.
        </p>
      ) : (
        <div className="mt-3 flex gap-2">
          <div className="min-w-0 flex-1">
            <Combobox
              id={id}
              value={text}
              onChange={setText}
              onSelect={add}
              options={options}
              exclude={roles}
              placeholder={roles.length ? "Add another role" : "e.g. Full Stack Web Developer"}
              maxLength={80}
              invalid={Boolean(error)}
              addLabel={(t) => `Add "${t}"`}
            />
          </div>
          <button
            type="button"
            onClick={() => add(text)}
            disabled={!text.trim()}
            className="border-line text-fg hover:bg-canvas h-12 rounded-xl border px-4 text-[15px] font-semibold disabled:opacity-50"
          >
            Add
          </button>
        </div>
      )}
      <FieldError message={error} />
    </div>
  );
}

export function SkillsField({
  skills,
  onAdd,
  onRemove,
  options,
  suggestions,
  suggestionsLabel,
  error,
}: {
  skills: string[];
  onAdd: (skill: string) => void;
  onRemove: (skill: string) => void;
  options: readonly string[];
  suggestions: string[];
  suggestionsLabel: string;
  error?: string;
}) {
  const [text, setText] = useState("");

  function add(raw: string) {
    raw
      .split(",")
      .map((p) => p.trim())
      .filter(Boolean)
      .forEach(onAdd);
    setText("");
  }

  return (
    <div>
      {skills.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="Your skills">
          {skills.map((skill) => (
            <li
              key={skill}
              className="border-line bg-surface text-fg flex h-9 max-w-full min-w-0 items-center gap-0.5 rounded-full border pr-1 pl-3.5 text-[15px] font-medium"
            >
              <span className="truncate">{skill}</span>
              <button
                type="button"
                onClick={() => onRemove(skill)}
                aria-label={`Remove ${skill}`}
                className="text-subtle hover:bg-canvas hover:text-fg grid h-7 w-7 shrink-0 place-items-center rounded-full"
              >
                <X size={14} aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-3 flex gap-2">
        <label htmlFor="skill-input" className="sr-only">
          Add a skill
        </label>
        <div className="min-w-0 flex-1">
          <Combobox
            id="skill-input"
            value={text}
            onChange={(next) => {
              if (next.includes(",")) add(next);
              else setText(next);
            }}
            onSelect={add}
            options={options}
            exclude={skills}
            placeholder="Search or type a skill, e.g. SQL"
            maxLength={40}
            invalid={Boolean(error)}
            addLabel={(t) => `Add "${t}"`}
          />
        </div>
        <button
          type="button"
          onClick={() => add(text)}
          disabled={!text.trim()}
          className="border-line text-fg hover:bg-canvas h-12 rounded-xl border px-4 text-[15px] font-semibold disabled:opacity-50"
        >
          Add
        </button>
      </div>
      <FieldError message={error} />

      {suggestions.length > 0 && (
        <div className="mt-4">
          <p className="text-subtle text-sm font-medium">{suggestionsLabel}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {suggestions.map((skill) => (
              <button
                key={skill}
                type="button"
                onClick={() => onAdd(skill)}
                className="border-line text-fg hover:bg-canvas flex h-9 items-center gap-1.5 rounded-full border border-dashed px-3.5 text-[15px]"
              >
                <Plus size={14} aria-hidden />
                {skill}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function lpaText(value: number | null): string {
  return value == null ? "" : String(value);
}

export function parseLpa(text: string): number | null {
  const n = Number(text.replace(/[^\d.]/g, ""));
  return text.trim() === "" || !Number.isFinite(n) ? null : n;
}

export function LpaInput({
  id,
  value,
  onChange,
  invalid,
}: {
  id: string;
  value: string;
  onChange: (text: string) => void;
  invalid: boolean;
}) {
  return (
    <div className="relative">
      <span className="text-subtle pointer-events-none absolute top-1/2 left-4 mt-1 -translate-y-1/2 text-[16px]">
        ₹
      </span>
      <input
        id={id}
        inputMode="decimal"
        className={`${inputClass} pr-14 pl-8`}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/[^\d.]/g, "").slice(0, 6))}
        placeholder="6.5"
        aria-invalid={invalid ? true : undefined}
      />
      <span className="text-subtle pointer-events-none absolute top-1/2 right-4 mt-1 -translate-y-1/2 text-[15px]">
        LPA
      </span>
    </div>
  );
}
