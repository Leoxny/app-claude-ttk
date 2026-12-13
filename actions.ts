"use server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { AuthError } from "next-auth";
import { ZodError } from "zod";
import { ForbiddenError, createStore, disconnectStore, listUserStores } from "@skale/core";
import { auth, signIn, signOut } from "@/auth";
import { prisma } from "@/lib/db";
import { ALL, STORE_COOKIE } from "@/lib/scope";

export type FormState = { error?: string; ok?: string };

export async function loginAction(_: FormState, form: FormData): Promise<FormState> {
  try {
    await signIn("credentials", { email: form.get("email"), password: form.get("password"), redirectTo: "/dashboard" });
  } catch (e) {
    if (e instanceof AuthError) return { error: "E-mail ou senha incorretos, ou muitas tentativas. Aguarde alguns minutos." };
    throw e; // redirect do Next
  }
  return {};
}

export async function logoutAction() { await signOut({ redirectTo: "/login" }); }

async function requireUser() {
  const s = await auth();
  if (!s?.user?.id) redirect("/login");
  return s.user.id;
}

export async function setActiveStore(id: string) {
  const userId = await requireUser();
  if (id !== ALL) {
    const mine = await listUserStores(prisma, userId);
    if (!mine.some((s) => s.id === id)) return; // loja de outro usuário: ignora
  }
  (await cookies()).set(STORE_COOKIE, id, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 90 });
  revalidatePath("/", "layout");
}

export async function createStoreAction(_: FormState, form: FormData): Promise<FormState> {
  const userId = await requireUser();
  try {
    const store = await createStore(prisma, userId, {
      name: form.get("name"),
      description: (form.get("description") as string) || undefined,
      region: form.get("region") || "BR",
      currency: form.get("currency") || "BRL",
    });
    await setActiveStore(store.id);
    revalidatePath("/lojas");
    return { ok: `Loja "${store.name}" criada.` };
  } catch (e) {
    if (e instanceof ZodError) return { error: "Confira os campos: nome com 2+ letras, região com 2 letras e moeda com 3 letras (ex.: BRL)." };
    throw e;
  }
}

export async function disconnectStoreAction(storeId: string): Promise<FormState> {
  const userId = await requireUser();
  try {
    const n = await disconnectStore(prisma, userId, storeId);
    revalidatePath("/lojas");
    return n ? { ok: "Conexão com o TikTok Shop revogada e tokens apagados." } : { error: "Esta loja não tem conexão para desconectar." };
  } catch (e) {
    if (e instanceof ForbiddenError) return { error: "Só o dono da loja pode desconectar." };
    throw e;
  }
}
