import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { getPrisma, withUser } from "@skale/db";
import { ForbiddenError, createStore, disconnectStore, encryptSecret, listUserStores, updateStore, withStore } from "../src";

const admin = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL_ADMIN! }) });
const app = getPrisma();

let storeA: string, storeB: string, storeC: string;

async function reset() {
  await admin.$executeRawUnsafe(`TRUNCATE "AuditLog","StoreConnection","StorePermission","Store","User" CASCADE`);
}

beforeAll(async () => {
  await reset();
  await admin.user.createMany({ data: [
    { id: "u1", email: "u1@t.dev", passwordHash: "x" },
    { id: "u2", email: "u2@t.dev", passwordHash: "x" },
  ] });
  storeA = (await createStore(app, "u1", { name: "Loja A" })).id;
  storeB = (await createStore(app, "u1", { name: "Loja B" })).id;
  storeC = (await createStore(app, "u2", { name: "Loja C" })).id;
  for (const [id, tag] of [[storeA, "A"], [storeB, "B"]] as const) {
    await withStore(app, "u1", id, (tx) => tx.storeConnection.create({
      data: { storeId: id, provider: "tiktok", externalShopId: `shop-${tag}`, status: "CONNECTED",
        accessTokenEnc: encryptSecret(`tok-${tag}`, `${id}:tiktok`) as Uint8Array<ArrayBuffer>,
        refreshTokenEnc: encryptSecret(`ref-${tag}`, `${id}:tiktok`) as Uint8Array<ArrayBuffer> },
    }));
  }
});
afterAll(async () => { await reset(); await admin.$disconnect(); await app.$disconnect(); });

describe("isolamento multi-loja (RLS)", () => {
  it("sem contexto, a role da aplicação não enxerga nada", async () => {
    expect(await app.store.count()).toBe(0);
    expect(await app.storeConnection.count()).toBe(0);
  });

  it("usuário lista só as próprias lojas", async () => {
    expect((await listUserStores(app, "u1")).map((s) => s.name).sort()).toEqual(["Loja A", "Loja B"]);
    expect((await listUserStores(app, "u2")).map((s) => s.name)).toEqual(["Loja C"]);
  });

  it("u2 não acessa loja de u1", async () => {
    await expect(withStore(app, "u2", storeA, async (tx) => tx.storeConnection.findMany())).rejects.toBeInstanceOf(ForbiddenError);
    await expect(updateStore(app, "u2", storeA, { name: "Invadida" })).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("dentro da loja A, conexões da loja B são invisíveis", async () => {
    const conns = await withStore(app, "u1", storeA, (tx) => tx.storeConnection.findMany());
    expect(conns).toHaveLength(1);
    expect(conns[0]!.externalShopId).toBe("shop-A");
  });

  it("não é possível gravar linha de outra loja estando no contexto da loja A", async () => {
    await expect(withStore(app, "u1", storeA, (tx) =>
      tx.storeConnection.create({ data: { storeId: storeB, provider: "tiktok", externalShopId: "x" } }),
    )).rejects.toThrow();
  });

  it("updateMany/deleteMany em A não alteram B", async () => {
    await withStore(app, "u1", storeA, (tx) => tx.storeConnection.updateMany({ data: { statusReason: "mexi" } }));
    const b = await withStore(app, "u1", storeB, (tx) => tx.storeConnection.findFirst());
    expect(b!.statusReason).toBeNull();
  });

  it("desconectar A apaga tokens de A e preserva B", async () => {
    expect(await disconnectStore(app, "u1", storeA)).toBe(1);
    const a = await withStore(app, "u1", storeA, (tx) => tx.storeConnection.findFirstOrThrow());
    const b = await withStore(app, "u1", storeB, (tx) => tx.storeConnection.findFirstOrThrow());
    expect(a.status).toBe("REVOKED");
    expect(a.accessTokenEnc).toBeNull();
    expect(b.status).toBe("CONNECTED");
    expect(b.accessTokenEnc).not.toBeNull();
  });

  it("papel VIEWER lê mas não edita", async () => {
    await admin.storePermission.create({ data: { storeId: storeC, userId: "u1", role: "VIEWER" } });
    await expect(withStore(app, "u1", storeC, (tx) => tx.store.findUnique({ where: { id: storeC } }))).resolves.toMatchObject({ name: "Loja C" });
    await expect(updateStore(app, "u1", storeC, { name: "Nova" })).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("auditoria é append-only e isolada por loja", async () => {
    await updateStore(app, "u1", storeB, { description: "teste" });
    const logs = await withStore(app, "u1", storeB, (tx) => tx.auditLog.findMany());
    expect(logs.length).toBeGreaterThan(0);
    expect(logs.every((l) => l.storeId === storeB || (l.storeId === null && l.userId === "u1"))).toBe(true);
    expect(logs.some((l) => l.storeId === storeA || l.storeId === storeC)).toBe(false);
    await expect(withStore(app, "u1", storeB, (tx) => tx.auditLog.deleteMany())).rejects.toThrow();
  });
});
