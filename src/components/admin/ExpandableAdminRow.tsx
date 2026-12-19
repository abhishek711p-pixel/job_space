"use client";

import { useId, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";

export default function ExpandableAdminRow({ id, columns, actionLabel, cells, children }: { id: string; columns: number; actionLabel: string; cells: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const detailsId = `${useId()}-${id}`;
  return (
    <>
      <tr className="hover:bg-canvas/50">
        {cells}
        <td className="px-4 py-3 text-right">
          <button type="button" aria-expanded={open} aria-controls={detailsId} onClick={() => setOpen(!open)} className="border-line text-fg hover:bg-canvas inline-flex items-center gap-2 whitespace-nowrap rounded-md border px-3 py-2 text-xs font-semibold">
            {open ? "Hide details" : actionLabel}<ChevronDown size={14} aria-hidden className={open ? "rotate-180" : ""} />
          </button>
        </td>
      </tr>
      <tr id={detailsId} hidden={!open}>
        <td colSpan={columns} className="bg-canvas/50 px-4 py-4">{children}</td>
      </tr>
    </>
  );
}
