"use client";
import { useActionState } from "react";
import { publishLineupxResultAction, syncLineupxResultAction } from "@/app/admin/rounds/actions";
export default function LineupxResultControls({ bookingId, ready }: { bookingId: string; ready: boolean }) {
  const [state, action, pending] = useActionState(ready ? publishLineupxResultAction : syncLineupxResultAction, {});
  return <form action={action} className="my-3 space-y-2"><input type="hidden" name="bookingId" value={bookingId} /><button type="submit" disabled={pending} className="bg-fg text-canvas rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-50">{pending ? "Working…" : ready ? "Publish result" : "Sync LineupX result"}</button>{state.message && <p role="status" className="text-subtle text-sm">{state.message}</p>}</form>;
}
