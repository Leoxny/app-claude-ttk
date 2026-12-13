"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { Check, ChevronDown, Layers, Plus, Store as StoreIcon } from "lucide-react";
import { setActiveStore } from "@/app/actions";

type S = { id: string; name: string; currency: string; status: string };

export function StoreSwitcher({ stores, activeId }: { stores: S[]; activeId: string | "all" | null }) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, []);
  const label = activeId === "all" ? "Todas as lojas" : stores.find((s) => s.id === activeId)?.name ?? "Selecionar loja";
  const pick = (id: string) => start(async () => { await setActiveStore(id); setOpen(false); });
  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen((o) => !o)} aria-haspopup="listbox" aria-expanded={open}
        className="flex items-center gap-2 rounded-full border border-line-strong bg-panel px-4 py-2 text-sm hover:border-accent">
        {activeId === "all" ? <Layers className="size-4" /> : <StoreIcon className="size-4" />}
        <span className="max-w-40 truncate">{label}</span>
        <ChevronDown className="size-4 text-muted" />
      </button>
      {open && (
        <div role="listbox" className="absolute right-0 z-20 mt-2 w-64 rounded-xl border border-line-strong bg-panel p-1.5 shadow-2xl">
          {stores.length > 1 && (
            <button role="option" aria-selected={activeId === "all"} onClick={() => pick("all")} disabled={pending}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-raised">
              <Layers className="size-4 text-muted" /><span className="flex-1">Todas as lojas</span>{activeId === "all" && <Check className="size-4 text-accent-soft" />}
            </button>
          )}
          {stores.map((s) => (
            <button key={s.id} role="option" aria-selected={activeId === s.id} onClick={() => pick(s.id)} disabled={pending}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-raised">
              <StoreIcon className="size-4 text-muted" /><span className="flex-1 truncate">{s.name}</span>
              <span className="text-xs text-muted">{s.currency}</span>{activeId === s.id && <Check className="size-4 text-accent-soft" />}
            </button>
          ))}
          <Link href="/lojas" onClick={() => setOpen(false)} className="mt-1 flex items-center gap-2 border-t border-line px-3 py-2 pt-3 text-sm text-accent-soft hover:text-fg">
            <Plus className="size-4" />Adicionar ou gerenciar lojas
          </Link>
        </div>
      )}
    </div>
  );
}
