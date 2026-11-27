"use client";

import { useSearchParams } from "next/navigation";
import { useActionState } from "react";
import { login } from "@/app/actions/auth";

const inputClass =
  "h-11 rounded-lg border border-black/[.12] bg-transparent px-3 text-sm text-black outline-none transition-colors placeholder:text-zinc-400 focus:border-zinc-900 aria-invalid:border-red-500 dark:border-white/[.18] dark:text-zinc-50 dark:focus:border-zinc-200";

export default function LoginForm() {
  const [state, action, pending] = useActionState(login, undefined);
  const searchParams = useSearchParams();
  const from = searchParams.get("from") ?? "";
  const expired = searchParams.has("expired");

  const message = state?.error ?? (expired ? "Su sesión expiró. Inicie sesión nuevamente." : null);

  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      <input type="hidden" name="from" value={from} />

      {message && (
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
        >
          {message}
        </p>
      )}

      <div className="flex flex-col gap-1.5">
        <label htmlFor="username" className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
          Usuario
        </label>
        <input
          id="username"
          name="username"
          type="text"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          required
          maxLength={50}
          defaultValue={state?.username}
          aria-invalid={!!state?.error || undefined}
          placeholder="Su usuario"
          className={inputClass}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="password" className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
          Contraseña
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          maxLength={72}
          aria-invalid={!!state?.error || undefined}
          placeholder="••••••••"
          className={inputClass}
        />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="mt-2 h-11 rounded-full bg-foreground text-sm font-medium text-background transition-colors hover:bg-[#383838] disabled:cursor-not-allowed disabled:opacity-60 dark:hover:bg-[#ccc]"
      >
        {pending ? "Ingresando…" : "Entrar"}
      </button>
    </form>
  );
}
