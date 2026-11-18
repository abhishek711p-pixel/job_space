"use client";

import { useRef, useState, useTransition } from "react";
import Link from "@/components/ui/Link";
import { useRouter } from "next/navigation";
import { Eye, FileText, RefreshCw } from "lucide-react";
import { replaceResumeAction } from "@/app/profile/actions";

const ACCEPT =
  ".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document";

/**
 * The learner's resume on the profile form: open it, or swap the file. Swapping keeps
 * the profile details as they are, and applications already sent keep their file.
 * With no resume yet, Upload goes to the reader that also fills in the profile.
 */
export default function ResumeCard({
  hasResume,
  name,
  uploaded,
  uploadHref,
}: {
  hasResume: boolean;
  name: string | null;
  /** Display date, for example "18 Nov 2026". */
  uploaded: string | null;
  uploadHref: string;
}) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  function upload(file: File) {
    setMessage(null);
    const form = new FormData();
    form.set("file", file);
    startTransition(async () => {
      const result = await replaceResumeAction(form);
      if (input.current) input.current.value = "";
      if (!result.ok) {
        setMessage({ ok: false, text: result.error });
        return;
      }
      setMessage({
        ok: true,
        text: "Resume replaced. Jobs you already applied to keep the resume you sent them.",
      });
      router.refresh();
    });
  }

  const button =
    "border-line text-fg hover:bg-canvas inline-flex h-10 items-center gap-1.5 rounded-xl border px-3.5 text-[14px] font-semibold transition-colors disabled:opacity-50";

  return (
    <section
      aria-labelledby="resume-heading"
      className="border-line bg-surface mt-6 rounded-2xl border p-4"
    >
      <div className="flex items-center gap-3">
        <span className="bg-canvas text-fg grid h-10 w-10 shrink-0 place-items-center rounded-xl">
          <FileText size={18} aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span id="resume-heading" className="text-fg block text-[15px] font-semibold">
            Resume
          </span>
          <span className="text-subtle block truncate text-sm">
            {hasResume
              ? `${name ?? "Uploaded"}${uploaded ? ` · ${uploaded}` : ""}`
              : "Not uploaded"}
          </span>
        </span>
        {!hasResume && (
          <Link href={uploadHref} className="text-accent shrink-0 text-[15px] font-semibold">
            Upload
          </Link>
        )}
      </div>

      {hasResume && (
        <div className="mt-3 flex flex-wrap gap-2 pl-[52px]">
          <a href="/profile/resume" target="_blank" rel="noopener" className={button}>
            <Eye size={15} aria-hidden />
            View
          </a>
          <button
            type="button"
            className={button}
            disabled={pending}
            onClick={() => input.current?.click()}
          >
            <RefreshCw size={15} className={pending ? "animate-spin" : ""} aria-hidden />
            {pending ? "Uploading…" : "Replace"}
          </button>
          <input
            ref={input}
            type="file"
            accept={ACCEPT}
            className="sr-only"
            tabIndex={-1}
            aria-label="Choose a new resume, PDF or Word, up to 2 MB"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) upload(file);
            }}
          />
        </div>
      )}

      {message && (
        <p
          role={message.ok ? "status" : "alert"}
          className={`mt-3 pl-[52px] text-sm ${message.ok ? "text-success" : "text-danger"}`}
        >
          {message.text}
        </p>
      )}
      {hasResume && !message && (
        <p className="text-subtle mt-2 pl-[52px] text-[13px]">
          PDF or Word, up to 2 MB. Your profile details stay as they are.
        </p>
      )}
    </section>
  );
}
