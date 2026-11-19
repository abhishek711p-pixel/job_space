"use client";

import { useActionState, useState } from "react";
import { Upload } from "lucide-react";
import { importCentresAction, type ImportState } from "@/app/admin/centres/actions";
import { CENTRE_CSV_COLUMNS, MAX_CENTRE_IMPORT } from "@/lib/qualify/centres";

const SAMPLE = [
  CENTRE_CSV_COLUMNS.join(","),
  'PW Vidyapeeth Laxmi Nagar,PW_VIDYAPEETH,"Vikas Marg, Laxmi Nagar",New Delhi,Delhi,110092,28.6304,77.2777,',
].join("\n");

const TEMPLATE_HREF = `data:text/csv;charset=utf-8,${encodeURIComponent(SAMPLE + "\n")}`;

/** Adds many centres at once from a CSV file or pasted rows. */
export default function CentreImport() {
  const [state, action, pending] = useActionState<ImportState, FormData>(importCentresAction, {});
  const [open, setOpen] = useState(false);

  return (
    <section className="border-line bg-surface rounded-2xl border">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="text-fg flex w-full items-center gap-2 px-4 py-3 text-left text-[15px] font-semibold"
      >
        <Upload size={18} aria-hidden />
        Import many centres from a CSV
      </button>
      {open && (
        <form action={action} className="border-line space-y-3 border-t p-4">
          <p className="text-subtle text-sm">
            Columns: <code className="text-fg">{CENTRE_CSV_COLUMNS.join(", ")}</code>. Brand is
            PW_SKILLS, PW_IOI, PW_PATHSHALA or PW_VIDYAPEETH. Give latitude and longitude, or a long
            Google Maps link in maps_link. Up to {MAX_CENTRE_IMPORT} rows per file. A centre whose
            name and city already exist is skipped.{" "}
            <a
              href={TEMPLATE_HREF}
              download="centres-template.csv"
              className="text-accent font-semibold"
            >
              Download template
            </a>
          </p>
          <label className="block">
            <span className="text-fg text-sm font-semibold">CSV file</span>
            <input type="file" name="file" accept=".csv,text/csv" className="ui-input mt-1.5" />
          </label>
          <label className="block">
            <span className="text-fg text-sm font-semibold">Or paste the rows</span>
            <textarea
              name="csv"
              rows={5}
              placeholder={SAMPLE}
              className="ui-input mt-1.5 font-mono text-sm"
            />
          </label>
          <button
            type="submit"
            disabled={pending}
            className="bg-fg text-canvas rounded-xl px-5 py-2.5 text-[15px] font-semibold disabled:opacity-50"
          >
            {pending ? "Importing…" : "Import"}
          </button>

          <div aria-live="polite">
            {state.added !== undefined && (
              <p className="bg-success-soft text-success rounded-xl px-4 py-3 text-sm font-medium">
                Added {state.added}. Skipped {state.skipped ?? 0} already listed.
              </p>
            )}
            {state.message && <p className="text-danger text-sm">{state.message}</p>}
            {state.errors && state.errors.length > 0 && (
              <div className="mt-2">
                <p className="text-danger text-sm font-semibold">
                  {state.errors.length} {state.errors.length === 1 ? "row was" : "rows were"} not
                  added:
                </p>
                <ul className="text-danger mt-1 max-h-48 list-disc overflow-y-auto pl-5 text-sm">
                  {state.errors.slice(0, 100).map((e) => (
                    <li key={`${e.line}-${e.message}`}>
                      Line {e.line}: {e.message}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </form>
      )}
    </section>
  );
}
