import Link from "next/link";
import { withStore } from "@skale/core";
import { getScope } from "@/lib/scope";
import { prisma } from "@/lib/db";

const KPIS = ["Vendas aprovadas", "Vendas pendentes", "Ticket médio", "Taxa de conversão", "Faturamento líquido"];

export default async function DashboardPage() {
  const { stores, active, userId } = await getScope();

  if (!active) {
    return (
      <Empty title="Cadastre a primeira loja" text="O painel é organizado por loja. Crie uma para começar.">
        <Link href="/lojas" className="rounded-lg bg-accent-strong px-4 py-2.5 text-sm font-medium hover:bg-accent">Adicionar loja</Link>
      </Empty>
    );
  }

  // Visão consolidada: uma linha por loja, cada uma na sua moeda. Nada é somado entre moedas.
  const targets = active === "all" ? stores : [active];
  const rows = await Promise.all(targets.map(async (s) => ({
    store: s,
    conn: await withStore(prisma, userId, s.id, (tx) => tx.storeConnection.findFirst({ where: { provider: "tiktok" }, select: { status: true, region: true } })),
  })));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">{active === "all" ? "Todas as lojas" : active.name}</h1>
        <p className="mt-1 text-sm text-muted">
          {active === "all" ? "Cada loja aparece na sua própria moeda; valores de moedas diferentes não são somados." : `Moeda ${active.currency} · região ${active.region}`}
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {KPIS.map((k) => (
          <div key={k} className="rounded-xl border border-line bg-panel p-4">
            <p className="text-xs text-muted">{k}</p>
            <p className="mt-2 text-2xl font-semibold text-muted/60" aria-label="sem dados">—</p>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-line bg-panel p-6">
        <h2 className="font-medium">Ainda não há pedidos para mostrar</h2>
        <p className="mt-1 max-w-prose text-sm text-muted">
          Os indicadores aparecem quando os pedidos forem sincronizados (Fase 4), pela integração oficial do TikTok Shop (Fase 3) ou pelo checkout próprio (Fase 5). Até lá, nenhum número é inventado aqui.
        </p>
      </div>

      <section>
        <h2 className="mb-3 text-sm font-medium text-muted">Lojas e conexão</h2>
        <div className="divide-y divide-line rounded-xl border border-line bg-panel">
          {rows.map(({ store, conn }) => (
            <div key={store.id} className="flex items-center justify-between px-5 py-4 text-sm">
              <div><p className="font-medium">{store.name}</p><p className="text-xs text-muted">{store.currency} · {store.region}</p></div>
              <span className="text-muted">{conn ? `TikTok Shop: ${conn.status.toLowerCase()}` : "TikTok Shop: não conectada"}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function Empty({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) {
  return (
    <div className="mx-auto mt-24 max-w-md text-center">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-2 text-sm text-muted">{text}</p>
      <div className="mt-6">{children}</div>
    </div>
  );
}
