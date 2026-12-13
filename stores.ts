import { z } from "zod";
import { PrismaClient, withUser } from "@skale/db";
import { audit } from "./audit";
import { withStore } from "./store-context";

export const createStoreSchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(500).optional(),
  region: z.string().length(2).toUpperCase().default("BR"),
  currency: z.string().length(3).toUpperCase().default("BRL"),
});
export const updateStoreSchema = createStoreSchema.partial().extend({ status: z.enum(["ACTIVE", "PAUSED", "ARCHIVED"]).optional() });

export async function createStore(prisma: PrismaClient, userId: string, input: unknown) {
  const data = createStoreSchema.parse(input);
  return withUser(prisma, userId, async (tx) => {
    const store = await tx.store.create({ data: { ...data, ownerId: userId } });
    // O contexto desta transação ainda não tem loja ativa; a auditoria entra com storeId nulo + userId (permitido pela policy).
    await audit(tx, { userId, action: "store.create", entity: "Store", entityId: store.id, meta: { name: store.name } });
    return store;
  });
}

export async function updateStore(prisma: PrismaClient, userId: string, storeId: string, input: unknown) {
  const data = updateStoreSchema.parse(input);
  return withStore(prisma, userId, storeId, async (tx) => {
    const store = await tx.store.update({ where: { id: storeId }, data });
    await audit(tx, { userId, storeId, action: "store.update", entity: "Store", entityId: storeId, meta: data });
    return store;
  }, { minRole: "MANAGER" });
}

/** "Desconectar" revoga a autorização e apaga os tokens, sem excluir a loja nem seus dados. */
export async function disconnectStore(prisma: PrismaClient, userId: string, storeId: string, provider = "tiktok") {
  return withStore(prisma, userId, storeId, async (tx) => {
    const r = await tx.storeConnection.updateMany({
      where: { storeId, provider },
      data: { status: "REVOKED", accessTokenEnc: null, refreshTokenEnc: null, statusReason: "Desconectada pelo usuário" },
    });
    await audit(tx, { userId, storeId, action: "store.disconnect", entity: "StoreConnection", meta: { provider, count: r.count } });
    return r.count;
  }, { minRole: "OWNER" });
}
