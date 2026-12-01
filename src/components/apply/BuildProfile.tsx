"use client";

import { useEffect, useRef, useState } from "react";
import Link from "@/components/ui/Link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Check,
  ChevronRight,
  FileText,
  FileWarning,
  Loader2,
  Lock,
  Minus,
  PencilLine,
  Upload,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { LinkedInIcon } from "@/components/auth/BrandIcons";
import { readResumeAction, type ResumeFound } from "@/app/jobs/[id]/apply/actions";

type Source = "resume" | "linkedin";

type Stage =
  | { kind: "choose"; error?: string }
  | { kind: "reading"; source: Source; fileName: string; found?: ResumeFound; tick: number }
  | { kind: "failed"; source: Source; fileName: string; error: string };

const STEPS = ["Uploading", "Contact details", "Experience", "Education", "Skills"] as const;

function stepResult(
  step: (typeof STEPS)[number],
  found: ResumeFound,
): { ok: boolean; note: string } {
  switch (step) {
    case "Uploading":
      return { ok: true, note: "Done" };
    case "Contact details":
      return found.contact ? { ok: true, note: "Found" } : { ok: false, note: "Add it next" };
    case "Experience":
      return found.experience
        ? { ok: true, note: `${found.experience} ${found.experience === 1 ? "role" : "roles"}` }
        : { ok: false, note: "Add it next" };
    case "Education":
      return found.education
        ? { ok: true, note: `${found.education} ${found.education === 1 ? "entry" : "entries"}` }
        : { ok: false, note: "Add it next" };
    case "Skills":
      return found.skills
        ? { ok: true, note: `${found.skills} ${found.skills === 1 ? "skill" : "skills"}` }
        : { ok: false, note: "Add it next" };
  }
}

const LOOK_FOR = [
  "Roles you've had and what you did in them",
  "Your degree and college",
  "Skills that match the job",
  "Expected CTC and notice period",
];

type Props = {
  profileHref: string;
};

export default function BuildProfile({ profileHref }: Props) {
  const router = useRouter();
  const resumeInput = useRef<HTMLInputElement>(null);
  const linkedinInput = useRef<HTMLInputElement>(null);
  const [stage, setStage] = useState<Stage>({ kind: "choose" });
  const [showLinkedinHelp, setShowLinkedinHelp] = useState(false);
  const reviewHref = (source: Source | "manual") => {
    const sep = profileHref.includes("?") ? "&" : "?";
    return source === "manual"
      ? profileHref.startsWith("/profile/career")
        ? `${profileHref}${sep}edit=1`
        : profileHref
      : `${profileHref}${sep}from=${source}`;
  };

  useEffect(() => {
    if (stage.kind !== "reading" || stage.tick >= STEPS.length) return;
    const wait = stage.found ? 280 : 650;
    const timer = setTimeout(() => {
      setStage((s) => {
        if (s.kind !== "reading") return s;
        if (!s.found && s.tick >= STEPS.length - 1) return s;
        return { ...s, tick: s.tick + 1 };
      });
    }, wait);
    return () => clearTimeout(timer);
  }, [stage]);

  async function upload(source: Source, file: File | undefined) {
    if (!file) return;
    setStage({ kind: "reading", source, fileName: file.name, tick: 0 });
    const data = new FormData();
    data.set("file", file);
    data.set("source", source);
    try {
      const result = await readResumeAction(data);
      if (result.ok) {
        setStage((s) => (s.kind === "reading" ? { ...s, found: result.found } : s));
      } else if (result.reason === "invalid") {
        setStage({ kind: "choose", error: result.error });
      } else if (result.reason === "signin") {
        router.refresh();
      } else {
        setStage({ kind: "failed", source, fileName: file.name, error: result.error });
      }
    } catch {
      setStage({
        kind: "failed",
        source,
        fileName: file.name,
        error: "The upload didn't go through. Check your connection and try again.",
      });
    }
  }

  const fileInputs = (
    <>
      <input
        ref={resumeInput}
        type="file"
        accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          void upload("resume", e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <input
        ref={linkedinInput}
        type="file"
        accept=".pdf,application/pdf"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          void upload("linkedin", e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </>
  );

  if (stage.kind === "reading") {
    const done = Boolean(stage.found) && stage.tick >= STEPS.length;
    return (
      <section className="mt-6" aria-live="polite">
        {fileInputs}
        <h1 className="text-fg text-[28px] leading-tight font-bold tracking-tight">
          {stage.source === "linkedin" ? "Reading your LinkedIn PDF" : "Reading your resume"}
        </h1>
        <p className="text-subtle mt-2 flex items-center gap-2 text-[15px]">
          <FileText size={16} aria-hidden />
          <span className="truncate">{stage.fileName}</span>
        </p>

        <ol className="border-line bg-surface mt-6 divide-y rounded-2xl border">
          {STEPS.map((step, i) => {
            const state =
              i < stage.tick ? "done" : i === stage.tick && !done ? "active" : "waiting";
            const result = stage.found && state === "done" ? stepResult(step, stage.found) : null;
            return (
              <li key={step} className="border-line flex items-center gap-3 px-4 py-3.5">
                <span
                  className={`grid h-7 w-7 shrink-0 place-items-center rounded-full ${
                    result
                      ? result.ok
                        ? "bg-success-soft text-success"
                        : "bg-canvas text-subtle"
                      : state === "done"
                        ? "bg-success-soft text-success"
                        : "bg-canvas text-subtle"
                  }`}
                >
                  {state === "active" ? (
                    <Loader2 size={15} className="animate-spin" aria-hidden />
                  ) : result && !result.ok ? (
                    <Minus size={15} aria-hidden />
                  ) : state === "done" ? (
                    <Check size={15} strokeWidth={2.5} aria-hidden />
                  ) : null}
                </span>
                <span
                  className={`flex-1 text-[16px] ${state === "waiting" ? "text-subtle" : "text-fg"}`}
                >
                  {step}
                </span>
                {result && (
                  <span className={`text-sm ${result.ok ? "text-fg font-medium" : "text-subtle"}`}>
                    {result.note}
                  </span>
                )}
              </li>
            );
          })}
        </ol>

        {done ? (
          <>
            <p className="text-subtle mt-4 text-[15px] leading-relaxed">
              We filled in what we could read. You&apos;ll check every part next, and nothing is
              shared until you save.
            </p>
            <Link
              href={reviewHref(stage.source)}
              className="bg-fg text-canvas mt-5 flex h-13 items-center justify-center gap-2 rounded-2xl text-[17px] font-semibold"
            >
              Review what we found
              <ArrowRight size={18} aria-hidden />
            </Link>
          </>
        ) : (
          <p className="text-subtle mt-4 text-[15px]">This takes a few seconds.</p>
        )}
      </section>
    );
  }

  if (stage.kind === "failed") {
    return (
      <section className="mt-6" role="alert">
        {fileInputs}
        <span className="bg-danger-soft text-danger grid h-12 w-12 place-items-center rounded-2xl">
          <FileWarning size={22} aria-hidden />
        </span>
        <h1 className="text-fg mt-4 text-[28px] leading-tight font-bold tracking-tight">
          We couldn&apos;t read that file
        </h1>
        <p className="text-subtle mt-2 text-[16px] leading-relaxed">{stage.error}</p>

        <div className="border-line bg-surface mt-6 rounded-2xl border p-4">
          <p className="text-fg text-[15px] font-semibold">What usually works</p>
          <ul className="text-subtle mt-2 space-y-1.5 text-[15px] leading-relaxed">
            <li>Upload the original PDF or Word file, not a scan or photo.</li>
            <li>Export it again from Google Docs, Word or Canva as PDF.</li>
            <li>Or fill it in yourself, then upload your resume before saving.</li>
          </ul>
        </div>

        <button
          type="button"
          onClick={() =>
            (stage.source === "linkedin" ? linkedinInput : resumeInput).current?.click()
          }
          className="bg-fg text-canvas mt-6 flex h-13 w-full items-center justify-center gap-2 rounded-2xl text-[17px] font-semibold"
        >
          <Upload size={18} aria-hidden />
          Try another file
        </button>
        <Link
          href={reviewHref("manual")}
          className="border-line text-fg hover:bg-canvas mt-3 flex h-13 items-center justify-center rounded-2xl border text-[16px] font-semibold"
        >
          Fill it in yourself
        </Link>
      </section>
    );
  }

  return (
    <section className="mt-6">
      {fileInputs}
      <h1 className="text-fg text-[28px] leading-tight font-bold tracking-tight">
        Build your profile in 2 minutes
      </h1>
      <p className="text-subtle mt-2 text-[16px] leading-relaxed">
        Companies you apply to see this with your passport. It needs your resume, skills and
        experience (Fresher is fine). Start from your resume and we&apos;ll fill in what we can.
      </p>

      {stage.error && (
        <p
          role="alert"
          className="bg-danger-soft text-danger mt-4 rounded-xl px-4 py-3 text-[15px]"
        >
          {stage.error}
        </p>
      )}

      <div className="mt-6 space-y-3">
        <OptionCard
          icon={Upload}
          title="Upload resume"
          detail="PDF or Word, up to 2 MB"
          badge="Fastest"
          onClick={() => resumeInput.current?.click()}
        />
        <div className="border-line bg-surface rounded-2xl border">
          <OptionCard
            icon={LinkedInIcon}
            title="Import from LinkedIn"
            detail="Upload your LinkedIn profile PDF"
            onClick={() => linkedinInput.current?.click()}
            bare
          />
          <div className="border-line border-t px-4 py-3">
            <button
              type="button"
              aria-expanded={showLinkedinHelp}
              onClick={() => setShowLinkedinHelp((v) => !v)}
              className="text-accent text-[15px] font-semibold"
            >
              {showLinkedinHelp ? "Hide steps" : "How do I get the PDF?"}
            </button>
            {showLinkedinHelp && (
              <ol className="text-subtle mt-2 list-decimal space-y-1 pl-5 text-[15px] leading-relaxed">
                <li>Open your profile on LinkedIn in a browser.</li>
                <li>
                  Tap <span className="text-fg font-medium">Resources</span> (or{" "}
                  <span className="text-fg font-medium">More</span>) under your name.
                </li>
                <li>
                  Choose <span className="text-fg font-medium">Save to PDF</span> and upload that
                  file here.
                </li>
              </ol>
            )}
          </div>
        </div>
        <OptionCard
          icon={PencilLine}
          title="Fill it in yourself"
          detail="Type it in. You'll still upload a resume to save."
          href={reviewHref("manual")}
        />
      </div>

      <section className="bg-canvas mt-6 rounded-2xl p-4" aria-labelledby="look-for">
        <h2 id="look-for" className="text-fg text-[16px] font-semibold">
          What we look for
        </h2>
        <ul className="mt-3 space-y-2">
          {LOOK_FOR.map((item) => (
            <li key={item} className="text-fg flex items-start gap-2.5 text-[15px] leading-snug">
              <Check size={16} className="text-success mt-0.5 shrink-0" aria-hidden />
              {item}
            </li>
          ))}
        </ul>
      </section>

      <p className="text-subtle mt-5 flex items-start gap-2.5 text-sm leading-relaxed">
        <Lock size={15} className="mt-0.5 shrink-0" aria-hidden />
        Only companies you apply to see your profile. Your resume is never shown publicly, and you
        check everything before it&apos;s saved.
      </p>
    </section>
  );
}

function OptionCard({
  icon: Icon,
  title,
  detail,
  badge,
  onClick,
  href,
  bare = false,
}: {
  icon: LucideIcon | typeof LinkedInIcon;
  title: string;
  detail: string;
  badge?: string;
  onClick?: () => void;
  href?: string;
  bare?: boolean;
}) {
  const className = `flex w-full items-center gap-4 p-4 text-left transition-colors hover:bg-canvas ${
    bare ? "rounded-t-2xl" : "border-line bg-surface rounded-2xl border"
  }`;
  const body = (
    <>
      <span className="bg-accent-soft text-accent grid h-11 w-11 shrink-0 place-items-center rounded-xl">
        <Icon size={20} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="text-fg text-[17px] font-semibold">{title}</span>
          {badge && (
            <span className="bg-success-soft text-success rounded-full px-2 py-0.5 text-xs font-semibold">
              {badge}
            </span>
          )}
        </span>
        <span className="text-subtle block text-[15px]">{detail}</span>
      </span>
      <ChevronRight size={18} className="text-subtle shrink-0" aria-hidden />
    </>
  );
  return href ? (
    <Link href={href} className={className}>
      {body}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={className}>
      {body}
    </button>
  );
}
