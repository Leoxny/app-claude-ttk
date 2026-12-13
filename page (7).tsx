import { withStore } from "@skale/core";
import { CreateStoreForm, DisconnectButton } from "@/components/store-forms";
import { getScope } from "@/lib/scope";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

const STATUS: Record<string, string> = { PENDING: "Aguardando autorização", CONNECTED: "Conectada", EXPIRED: "Autorização expirada", REVOKED: "Desconectada", ERROR: "Com erro" };

export default async function StoresPage() {
  const { stores, userId } = await getScope();
  const rows = await Promise.all(stores.map(async (s) => ({
    store: s,
    conn: await withStore(prisma, userId, s.id, (tx) => tx.storeConnection.findFirst({ where: { provider: "tiktok" } })),
  })));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Lojas</h1>
        <p className="mt-1 text-sm text-muted">Cada loja tem dados, credenciais e configurações isolados das demais.</p>
      </div>

      <CreateStoreForm />

      <div className="divide-y divide-line rounded-xl border border-line bg-panel">
        {rows.length === 0 && <p className="p-5 text-sm text-muted">Nenhuma loja cadastrada ainda.</p>}
        {rows.map(({ store, conn }) => (
          <div key={store.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
            <div>
              <p className="font-medium">{store.name}</p>
              <p className="text-xs text-muted">{store.currency} · {store.region} · {store.status === "ACTIVE" ? "ativa" : store.status.toLowerCase()}</p>
            </div>
            <div className="flex items-center gap-5 text-sm">
              <span className="text-muted">TikTok Shop: {conn ? STATUS[conn.status] : "não conectada"}{conn?.statusReason ? ` (${conn.statusReason})` : ""}</span>
              {conn && conn.status !== "REVOKED" && <DisconnectButton storeId={store.id} />}
            </div>
          </div>
        ))}
      </div>
      <p className="text-xs text-muted">O botão para conectar ao TikTok Shop entra na Fase 3, junto com o fluxo OAuth do Partner Center.</p>
    </div>
  );
}
