// Seed de DESENVOLVIMENTO: cria o admin e duas lojas vazias. Nenhum dado de venda fictício.
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";

const url = process.env.DATABASE_URL_ADMIN;
if (!url) throw new Error("DATABASE_URL_ADMIN não definido");
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });

const email = process.env.SEED_ADMIN_EMAIL ?? "admin@skale.local";
const password = process.env.SEED_ADMIN_PASSWORD ?? "trocar-esta-senha";

async function main() {
  const user = await prisma.user.upsert({
    where: { email },
    update: {},
    create: { id: "usr_admin", email, name: "Admin", passwordHash: await bcrypt.hash(password, 12) },
  });
  for (const [id, name] of [["sto_loja_a", "Loja A"], ["sto_loja_b", "Loja B"]] as const) {
    await prisma.store.upsert({ where: { id }, update: {}, create: { id, name, ownerId: user.id } });
  }
  console.log(`Seed ok. Login: ${email}`);
}
main().finally(() => prisma.$disconnect());
