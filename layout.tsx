import { LogOut } from "lucide-react";
import { Sidebar } from "@/components/sidebar";
import { StoreSwitcher } from "@/components/store-switcher";
import { getScope } from "@/lib/scope";
import { logoutAction } from "../actions";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { stores, active, user } = await getScope();
  const activeId = active === "all" ? "all" : active?.id ?? null;
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-end gap-3 border-b border-line px-6">
          <StoreSwitcher stores={stores.map((s) => ({ id: s.id, name: s.name, currency: s.currency, status: s.status }))} activeId={activeId} />
          <form action={logoutAction}>
            <button title={`Sair (${user.email})`} aria-label="Sair" className="grid size-9 place-items-center rounded-full border border-line-strong text-muted hover:border-accent hover:text-fg">
              <LogOut className="size-4" />
            </button>
          </form>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8">{children}</main>
      </div>
    </div>
  );
}
