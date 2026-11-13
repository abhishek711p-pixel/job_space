"use client";

import { useActionState } from "react";
import { CircleAlert } from "lucide-react";
import { adminLoginAction, type AdminLoginState } from "./actions";

export default function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<AdminLoginState, FormData>(adminLoginAction, {});

  return (
    <form action={action} className="mt-6 space-y-4" noValidate>
      <input type="hidden" name="next" value={next} />
      <div>
        <label htmlFor="admin-email" className="text-fg text-[14px] font-semibold">
          Email
        </label>
        <input
          id="admin-email"
          name="email"
          type="email"
          autoComplete="username"
          defaultValue={state.email}
          required
          className="ui-input mt-1.5 w-full"
        />
      </div>
      <div>
        <label htmlFor="admin-password" className="text-fg text-[14px] font-semibold">
          Password
        </label>
        <input
          id="admin-password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="ui-input mt-1.5 w-full"
        />
      </div>

      <div aria-live="polite">
        {state.message && (
          <p className="text-danger flex items-start gap-2 text-[14px]">
            <CircleAlert size={16} className="mt-0.5 shrink-0" aria-hidden />
            {state.message}
          </p>
        )}
      </div>

      <button
        type="submit"
        disabled={pending}
        className="bg-accent shadow-accent w-full rounded-xl py-3 text-[15px] font-semibold text-white transition hover:brightness-95 disabled:opacity-60"
      >
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
