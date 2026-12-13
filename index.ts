import { PrismaClient, Prisma } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

export * from "@prisma/client";

const globalForPrisma = globalThis as unknown as { __skalePrisma?: PrismaClient };

/** Cliente da aplicação: conecta como `skale_app` (sem BYPASSRLS). */
export function getPrisma(url = process.env.DATABASE_URL): PrismaClient {
  if (!url) throw new Error("DATABASE_URL não definido");
  if (url === process.env.DATABASE_URL && globalForPrisma.__skalePrisma) return globalForPrisma.__skalePrisma;
  const client = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
  if (url === process.env.DATABASE_URL) globalForPrisma.__skalePrisma = client;
  return client;
}

export type Tx = Prisma.TransactionClient;

async function setContext(tx: Tx, userId: string | null, storeId: string | null) {
  // set_config(..., true) = escopo da transação (equivale a SET LOCAL), seguro com pool.
  await tx.$executeRaw`SELECT set_config('app.user_id', ${userId ?? ""}, true), set_config('app.store_id', ${storeId ?? ""}, true)`;
}

/** Transação com contexto de usuário (sem loja ativa): lista lojas, cria loja. */
export function withUser<T>(prisma: PrismaClient, userId: string, fn: (tx: Tx) => Promise<T>): Promise<T> {
  return prisma.$transaction(async (tx) => {
    await setContext(tx, userId, null);
    return fn(tx);
  });
}

/** Transação com usuário + loja ativa. O Postgres só devolve linhas dessa loja. */
export function withStoreTx<T>(
  prisma: PrismaClient,
  userId: string,
  storeId: string,
  fn: (tx: Tx) => Promise<T>,
): Promise<T> {
  return prisma.$transaction(async (tx) => {
    await setContext(tx, userId, storeId);
    return fn(tx);
  });
}
