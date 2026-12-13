import { PrismaClient, StoreRole, Tx, withStoreTx, withUser } from "@skale/db";

export class ForbiddenError extends Error {
  constructor(msg = "Sem acesso a esta loja") { super(msg); this.name = "ForbiddenError"; }
}

export type StoreContext = { userId: string; storeId: string; role: StoreRole };

const rank: Record<StoreRole, number> = { VIEWER: 0, MANAGER: 1, OWNER: 2 };

/** Resolve o papel do usuário na loja. O RLS já esconde lojas alheias; aqui calculamos o papel. */
export async function resolveStoreContext(prisma: PrismaClient, userId: string, storeId: string): Promise<StoreContext> {
  return withStoreTx(prisma, userId, storeId, async (tx) => {
    const store = await tx.store.findUnique({ where: { id: storeId }, select: { ownerId: true } });
    if (!store) throw new ForbiddenError();
    if (store.ownerId === userId) return { userId, storeId, role: "OWNER" as const };
    const perm = await tx.storePermission.findUnique({ where: { storeId_userId: { storeId, userId } } });
    if (!perm) throw new ForbiddenError();
    return { userId, storeId, role: perm.role };
  });
}

/**
 * Único caminho para acessar dados de uma loja. Toda rota/ação passa por aqui:
 * valida o papel mínimo e entrega uma transação já travada no storeId.
 */
export async function withStore<T>(
  prisma: PrismaClient,
  userId: string,
  storeId: string,
  fn: (tx: Tx, ctx: StoreContext) => Promise<T>,
  opts: { minRole?: StoreRole } = {},
): Promise<T> {
  const ctx = await resolveStoreContext(prisma, userId, storeId);
  if (opts.minRole && rank[ctx.role] < rank[opts.minRole]) throw new ForbiddenError("Permissão insuficiente");
  return withStoreTx(prisma, userId, storeId, (tx) => fn(tx, ctx));
}

export async function listUserStores(prisma: PrismaClient, userId: string) {
  return withUser(prisma, userId, (tx) =>
    tx.store.findMany({ where: { status: { not: "ARCHIVED" } }, orderBy: { createdAt: "asc" } }),
  );
}
