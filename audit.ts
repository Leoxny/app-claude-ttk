import type { Tx } from "@skale/db";

export async function audit(
  tx: Tx,
  e: { userId: string; storeId?: string | null; action: string; entity?: string; entityId?: string; meta?: object; ip?: string },
) {
  await tx.auditLog.create({
    data: { userId: e.userId, storeId: e.storeId ?? null, action: e.action, entity: e.entity, entityId: e.entityId, meta: e.meta as never, ip: e.ip },
  });
}
