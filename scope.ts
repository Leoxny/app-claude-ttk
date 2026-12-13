import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { listUserStores } from "@skale/core";
import type { Store } from "@skale/db";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";

export const STORE_COOKIE = "skale_store";
export const ALL = "all" as const;

/** Sessão + lojas do usuário + loja ativa (ou "all" para a visão consolidada). */
export async function getScope() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const userId = session.user.id;
  const stores = await listUserStores(prisma, userId);
  const raw = (await cookies()).get(STORE_COOKIE)?.value;
  const active: Store | typeof ALL | null = raw === ALL ? ALL : stores.find((s) => s.id === raw) ?? stores[0] ?? null;
  return { userId, user: session.user, stores, active };
}
