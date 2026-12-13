"use client";
import { useActionState } from "react";
import { loginAction, type FormState } from "../actions";

export default function LoginPage() {
  const [state, action, pending] = useActionState<FormState, FormData>(loginAction, {});
  return (
    <main className="grid min-h-screen place-items-center px-4">
      <form action={action} className="w-full max-w-sm space-y-5 rounded-2xl border border-line bg-panel p-8">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Entrar no Skale</h1>
          <p className="mt-1 text-sm text-muted">Use a conta administrativa.</p>
        </div>
        <label className="block text-sm">
          <span className="text-muted">E-mail</span>
          <input name="email" type="email" required autoComplete="username"
            className="mt-1.5 w-full rounded-lg border border-line-strong bg-raised px-3 py-2.5 outline-none focus:border-accent" />
        </label>
        <label className="block text-sm">
          <span className="text-muted">Senha</span>
          <input name="password" type="password" required autoComplete="current-password"
            className="mt-1.5 w-full rounded-lg border border-line-strong bg-raised px-3 py-2.5 outline-none focus:border-accent" />
        </label>
        {state.error && <p role="alert" className="text-sm text-bad">{state.error}</p>}
        <button disabled={pending}
          className="w-full rounded-lg bg-accent-strong px-4 py-2.5 font-medium transition hover:bg-accent disabled:opacity-60">
          {pending ? "Entrando…" : "Entrar"}
        </button>
      </form>
    </main>
  );
}
