"use client";
import { useActionState, useState, useTransition } from "react";
import { createStoreAction, disconnectStoreAction, type FormState } from "@/app/actions";

const field = "mt-1.5 w-full rounded-lg border border-line-strong bg-raised px-3 py-2.5 text-sm outline-none focus:border-accent";

export function CreateStoreForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(createStoreAction, {});
  return (
    <form action={action} className="grid gap-4 rounded-xl border border-line bg-panel p-5 sm:grid-cols-6">
      <label className="text-sm text-muted sm:col-span-3">Nome da loja
        <input name="name" required minLength={2} maxLength={80} className={field} /></label>
      <label className="text-sm text-muted sm:col-span-2">Região
        <input name="region" defaultValue="BR" maxLength={2} className={field} /></label>
      <label className="text-sm text-muted sm:col-span-1">Moeda
        <input name="currency" defaultValue="BRL" maxLength={3} className={field} /></label>
      <label className="text-sm text-muted sm:col-span-6">Descrição (opcional)
        <input name="description" maxLength={500} className={field} /></label>
      <div className="flex items-center gap-4 sm:col-span-6">
        <button disabled={pending} className="rounded-lg bg-accent-strong px-4 py-2.5 text-sm font-medium hover:bg-accent disabled:opacity-60">
          {pending ? "Criando…" : "Adicionar loja"}
        </button>
        {state.error && <p role="alert" className="text-sm text-bad">{state.error}</p>}
        {state.ok && <p role="status" className="text-sm text-ok">{state.ok}</p>}
      </div>
    </form>
  );
}

export function DisconnectButton({ storeId }: { storeId: string }) {
  const [confirming, setConfirming] = useState(false);
  const [msg, setMsg] = useState<FormState>({});
  const [pending, start] = useTransition();
  if (msg.ok || msg.error) return <span className={`text-sm ${msg.ok ? "text-ok" : "text-bad"}`} role="status">{msg.ok ?? msg.error}</span>;
  if (!confirming) return <button onClick={() => setConfirming(true)} className="text-sm text-muted underline-offset-4 hover:text-bad hover:underline">Desconectar</button>;
  return (
    <span className="flex items-center gap-3 text-sm">
      <span className="text-muted">Apagar os tokens desta loja?</span>
      <button disabled={pending} onClick={() => start(async () => setMsg(await disconnectStoreAction(storeId)))} className="text-bad hover:underline">Sim, desconectar</button>
      <button onClick={() => setConfirming(false)} className="text-muted hover:text-fg">Cancelar</button>
    </span>
  );
}
