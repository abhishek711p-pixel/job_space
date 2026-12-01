"use client";

import { useRef, useState, useTransition } from "react";
import { FileText, Loader2, Sparkles, UploadCloud, X, CheckCircle2 } from "lucide-react";
import { parseJdAction, type ParseJdResult } from "@/app/admin/actions";
import type { ParsedJdFields } from "@/lib/admin/jd-parser";

type Props = {
  defaultValue: string;
  categories: { slug: string; name: string }[];
  error?: string;
  a11yProps?: Record<string, unknown>;
  onApplyFields: (result: {
    text: string;
    fields: ParsedJdFields;
    extractedCount: number;
    fileName?: string;
  }) => void;
  onChangeText?: () => void;
};

export default function JdUploadArea({
  defaultValue,
  categories,
  error,
  a11yProps,
  onApplyFields,
  onChangeText,
}: Props) {
  const [mode, setMode] = useState<"write" | "upload">("write");
  const [currentText, setCurrentText] = useState(defaultValue);
  const [fileName, setFileName] = useState<string | null>(null);
  const [fileSize, setFileSize] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [parseSummary, setParseSummary] = useState<{ count: number; fields: string[] } | null>(
    null,
  );
  const [isPending, startTransition] = useTransition();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const handleProcess = (file?: File, textToParse?: string) => {
    setErrorMessage(null);
    setParseSummary(null);

    const fd = new FormData();
    if (file) {
      fd.append("file", file);
    } else {
      const text = textToParse ?? textareaRef.current?.value ?? currentText;
      if (!text.trim()) {
        setErrorMessage("Please enter or paste JD text first, or upload a file.");
        return;
      }
      fd.append("text", text);
    }

    fd.append("categories", JSON.stringify(categories));

    startTransition(async () => {
      try {
        const res: ParseJdResult = await parseJdAction(fd);
        if (!res.ok) {
          setErrorMessage(res.error);
          return;
        }

        setCurrentText(res.text);
        if (textareaRef.current) {
          textareaRef.current.value = res.text;
        }

        const filledKeys = Object.entries(res.fields)
          .filter(([k, v]) => k !== "description" && Boolean(v))
          .map(([k]) => {
            const labels: Record<string, string> = {
              title: "Title",
              companyName: "Company",
              industry: "Category",
              workMode: "Work mode",
              type: "Job type",
              city: "City",
              salaryMinLpa: "Salary",
              stipendMin: "Stipend",
              expMin: "Experience",
              skills: "Skills",
              responsibilities: "Responsibilities",
              mustHaves: "Requirements",
              goodToHaves: "Good to have",
              summary: "Summary",
              education: "Education",
              openings: "Openings",
            };
            return labels[k] ?? k;
          });

        setParseSummary({ count: res.extractedCount, fields: filledKeys });
        onApplyFields({
          text: res.text,
          fields: res.fields,
          extractedCount: res.extractedCount,
          fileName: res.fileName,
        });
      } catch (err) {
        setErrorMessage(err instanceof Error ? err.message : "Failed to parse job description.");
      }
    });
  };

  const onFileSelected = (file: File) => {
    if (!file) return;
    setFileName(file.name);
    setFileSize(formatFileSize(file.size));
    handleProcess(file);
  };

  return (
    <div className="space-y-3">
      {/* Tab Switcher & Action Button */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="border-line bg-canvas flex items-center rounded-xl border p-1 text-sm font-medium">
          <button
            type="button"
            onClick={() => setMode("write")}
            className={`rounded-lg px-3 py-1.5 transition-colors ${
              mode === "write"
                ? "bg-surface text-fg font-semibold shadow-xs"
                : "text-subtle hover:text-fg"
            }`}
          >
            Type / Paste Text
          </button>
          <button
            type="button"
            onClick={() => setMode("upload")}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-colors ${
              mode === "upload"
                ? "bg-surface text-fg font-semibold shadow-xs"
                : "text-subtle hover:text-fg"
            }`}
          >
            <UploadCloud size={15} aria-hidden />
            Upload PDF / Word / TXT
          </button>
        </div>

        <button
          type="button"
          disabled={isPending}
          onClick={() => handleProcess()}
          className="border-line bg-surface text-fg hover:bg-canvas inline-flex items-center gap-2 rounded-xl border px-3.5 py-1.5 text-xs font-semibold shadow-xs transition-colors disabled:opacity-50"
        >
          {isPending ? (
            <Loader2 size={14} className="text-accent animate-spin" aria-hidden />
          ) : (
            <Sparkles size={14} className="text-accent" aria-hidden />
          )}
          {isPending ? "Parsing JD & filling fields..." : "Auto-fill fields from JD"}
        </button>
      </div>

      {/* Upload Zone (when in upload tab) */}
      {mode === "upload" && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            const dropped = e.dataTransfer.files?.[0];
            if (dropped) onFileSelected(dropped);
          }}
          className={`border-line bg-surface/60 hover:bg-surface relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition-colors ${
            dragOver ? "border-accent bg-accent-soft/30" : ""
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,.doc,.txt,.md"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onFileSelected(file);
            }}
          />

          {fileName ? (
            <div className="flex flex-wrap items-center justify-center gap-3">
              <span className="bg-canvas border-line text-accent grid h-10 w-10 place-items-center rounded-xl border">
                <FileText size={20} />
              </span>
              <div className="text-left">
                <p className="text-fg text-sm font-semibold">{fileName}</p>
                <p className="text-subtle text-xs">{fileSize}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setFileName(null);
                  setFileSize(null);
                  if (fileInputRef.current) fileInputRef.current.value = "";
                }}
                className="text-subtle hover:text-danger ml-2 p-1"
                aria-label="Remove uploaded file"
              >
                <X size={16} />
              </button>
            </div>
          ) : (
            <>
              <div className="bg-canvas border-line text-accent grid h-12 w-12 place-items-center rounded-2xl border shadow-xs">
                <UploadCloud size={24} />
              </div>
              <p className="text-fg mt-3 text-sm font-semibold">
                Drop your Job Description PDF or Word document here
              </p>
              <p className="text-subtle mt-1 text-xs">Supports .pdf, .docx, .txt up to 5 MB</p>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="bg-fg text-canvas mt-3.5 rounded-xl px-4 py-2 text-xs font-semibold transition-opacity hover:opacity-90"
              >
                Browse file
              </button>
            </>
          )}
        </div>
      )}

      {/* Textarea for Job Description */}
      <div>
        <textarea
          ref={textareaRef}
          id="description"
          name="description"
          rows={9}
          defaultValue={defaultValue}
          onChange={(e) => {
            setCurrentText(e.target.value);
            onChangeText?.();
          }}
          className="ui-input min-h-[200px] font-mono text-[13px] leading-relaxed"
          placeholder="Paste or write the full Job Description (Responsibilities, Requirements, Skills, Compensation, About the company)..."
          {...a11yProps}
        />
      </div>

      {/* Parse Feedback Banner */}
      {parseSummary && (
        <div className="border-accent/30 bg-accent-soft text-fg flex items-start gap-2.5 rounded-xl border p-3.5 text-xs">
          <CheckCircle2 size={16} className="text-accent mt-0.5 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="text-accent font-semibold">
              Successfully parsed and auto-filled {parseSummary.count} fields from the JD:
            </p>
            <p className="text-subtle mt-1 leading-relaxed">
              {parseSummary.fields.join(", ")}. You can review and edit each field below before
              publishing.
            </p>
          </div>
        </div>
      )}

      {errorMessage && (
        <p className="border-danger/30 bg-danger-soft text-danger rounded-xl border p-3 text-xs font-medium">
          {errorMessage}
        </p>
      )}

      {error && <p className="text-danger text-xs font-medium">{error}</p>}
    </div>
  );
}
