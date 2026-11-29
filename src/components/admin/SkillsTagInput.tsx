"use client";

import { useRef, useState } from "react";
import { X } from "lucide-react";

const DEFAULT_MAX_TAGS = 20;
const MAX_TAG_LENGTH = 40;

type Props = {
  id: string;
  name: string;
  initialValue: string;
  maxTags?: number;
  invalid?: boolean;
  describedBy?: string;
  onValueChange?: () => void;
};

function parseInitialTags(raw: string, maxTags: number): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of raw.split(",")) {
    const trimmed = part.trim().slice(0, MAX_TAG_LENGTH);
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(trimmed);
    if (out.length >= maxTags) break;
  }
  return out;
}

export default function SkillsTagInput({
  id,
  name,
  initialValue,
  maxTags = DEFAULT_MAX_TAGS,
  invalid,
  describedBy,
  onValueChange,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [tags, setTags] = useState<string[]>(() => parseInitialTags(initialValue, maxTags));
  const [draft, setDraft] = useState("");

  function updateTags(compute: (prev: string[]) => string[]) {
    const next = compute(tags);
    if (next === tags) return;
    setTags(next);
    onValueChange?.();
  }

  function commitTags(candidates: string[]) {
    updateTags((prev) => {
      const seen = new Set(prev.map((t) => t.toLowerCase()));
      const next = [...prev];
      for (const raw of candidates) {
        if (next.length >= maxTags) break;
        const trimmed = raw.trim().slice(0, MAX_TAG_LENGTH);
        if (!trimmed) continue;
        const key = trimmed.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        next.push(trimmed);
      }
      return next.length === prev.length ? prev : next;
    });
  }

  function removeTag(index: number) {
    updateTags((prev) => prev.filter((_, i) => i !== index));
    inputRef.current?.focus();
  }

  function addDraft() {
    if (!draft.trim()) {
      setDraft("");
      return;
    }
    commitTags(draft.split(","));
    setDraft("");
  }

  function handleChange(value: string) {
    if (value.includes(",")) {
      const parts = value.split(",");
      const remainder = parts.pop() ?? "";
      commitTags(parts);
      setDraft(remainder);
      return;
    }
    setDraft(value);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      addDraft();
    } else if (e.key === "Backspace" && draft === "" && tags.length > 0) {
      e.preventDefault();
      updateTags((prev) => prev.slice(0, -1));
    }
  }

  function handlePaste(e: React.ClipboardEvent<HTMLInputElement>) {
    const pasted = e.clipboardData.getData("text");
    if (!pasted.includes(",")) return;
    e.preventDefault();
    commitTags(`${draft}${pasted}`.split(","));
    setDraft("");
  }

  const atLimit = tags.length >= maxTags;

  return (
    <div>
      <input type="hidden" name={name} value={tags.join(", ")} />
      <div
        onClick={() => inputRef.current?.focus()}
        className={`bg-surface focus-within:border-accent focus-within:ring-accent-soft flex min-h-11 flex-wrap items-center gap-1.5 rounded-xl border px-3 py-2 transition-[border-color,box-shadow] focus-within:ring-[3px] ${
          invalid
            ? "border-danger focus-within:border-danger focus-within:ring-danger-soft"
            : "border-line"
        }`}
      >
        {tags.map((tag, index) => (
          <span
            key={tag.toLowerCase()}
            className="bg-accent-soft text-fg inline-flex max-w-full items-center gap-1 rounded-full px-2.5 py-1 text-[13px] font-medium"
          >
            <span className="truncate">{tag}</span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                removeTag(index);
              }}
              aria-label={`Remove ${tag}`}
              className="text-subtle hover:bg-danger-soft hover:text-danger grid h-4 w-4 shrink-0 place-items-center rounded-full transition-colors"
            >
              <X size={12} aria-hidden />
            </button>
          </span>
        ))}
        <input
          ref={inputRef}
          id={id}
          type="text"
          value={draft}
          maxLength={MAX_TAG_LENGTH}
          disabled={atLimit && draft === ""}
          placeholder={
            atLimit
              ? `Maximum ${maxTags} skills reached`
              : tags.length === 0
                ? "Type a skill and press Enter or comma"
                : "Add skill"
          }
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          onChange={(e) => handleChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          onBlur={addDraft}
          className="text-fg placeholder:text-muted min-w-[140px] flex-1 bg-transparent py-1 text-[15px] focus:outline-none disabled:cursor-not-allowed"
        />
      </div>
    </div>
  );
}
