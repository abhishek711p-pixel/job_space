"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Building2, ImagePlus, Trash2 } from "lucide-react";
import { LOGO_ACCEPT, LOGO_MAX_BYTES } from "@/lib/admin/logo";

type Props = {
  currentUrl?: string;
  companyName: string;
  color: string;
  error?: string;
};

export default function LogoField({ currentUrl, companyName, color, error }: Props) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [removed, setRemoved] = useState(false);
  const [localError, setLocalError] = useState("");

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  function pick(file: File | undefined) {
    setLocalError("");
    if (!file) return;
    if (!LOGO_ACCEPT.split(",").includes(file.type)) {
      setLocalError("Use a PNG, JPG or WEBP image.");
      if (inputRef.current) inputRef.current.value = "";
      return;
    }
    if (file.size > LOGO_MAX_BYTES) {
      setLocalError("Logo must be 512 KB or smaller.");
      if (inputRef.current) inputRef.current.value = "";
      return;
    }
    setPreview(URL.createObjectURL(file));
    setRemoved(false);
  }

  function clear() {
    if (inputRef.current) inputRef.current.value = "";
    setPreview(null);
    setLocalError("");
    if (currentUrl) setRemoved(true);
  }

  const shown = preview ?? (removed ? null : currentUrl);
  const message = localError || error;

  return (
    <div className="md:col-span-2">
      <span className="text-fg block text-[15px] font-medium">Company logo</span>
      <div className="mt-2 flex flex-wrap items-center gap-4">
        <span
          className={`grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-2xl ${
            shown ? "border-line border bg-white" : ""
          }`}
          style={shown ? undefined : { backgroundColor: color }}
        >
          {shown ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={shown} alt="Logo preview" className="h-full w-full object-contain p-1.5" />
          ) : companyName?.trim() ? (
            <span aria-hidden className="text-2xl font-semibold text-white">
              {companyName.trim().charAt(0).toUpperCase()}
            </span>
          ) : (
            <div className="flex flex-col items-center justify-center gap-0.5 text-white/80">
              <Building2 size={22} aria-hidden />
              <span className="text-[10px] font-semibold tracking-wider uppercase">Logo</span>
            </div>
          )}
        </span>

        <div className="flex flex-wrap gap-2">
          <label
            htmlFor={id}
            className="border-line bg-surface text-fg hover:bg-canvas has-[:focus-visible]:ring-accent-soft flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2.5 text-[15px] font-medium has-[:focus-visible]:ring-[3px]"
          >
            <ImagePlus size={17} aria-hidden />
            {shown ? "Replace logo" : "Upload logo"}
            <input
              ref={inputRef}
              id={id}
              name="logo"
              type="file"
              accept={LOGO_ACCEPT}
              onChange={(e) => pick(e.target.files?.[0])}
              className="sr-only"
              aria-describedby={`${id}-hint`}
              aria-invalid={message ? true : undefined}
            />
          </label>
          {shown && (
            <button
              type="button"
              onClick={clear}
              className="text-danger hover:bg-danger-soft flex items-center gap-2 rounded-xl px-3 py-2.5 text-[15px] font-medium"
            >
              <Trash2 size={16} aria-hidden />
              Remove
            </button>
          )}
        </div>
      </div>
      {removed && <input type="hidden" name="removeLogo" value="on" />}
      <p
        id={`${id}-hint`}
        role={message ? "alert" : undefined}
        className={`mt-2 text-sm ${message ? "text-danger" : "text-subtle"}`}
      >
        {message ??
          "Square PNG, JPG or WEBP, up to 512 KB. Shown on job cards and pages instead of the colour tile. Without a logo, the colour and first letter are used."}
      </p>
    </div>
  );
}
