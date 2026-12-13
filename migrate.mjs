// Aplica packages/db/prisma/migrations/*/migration.sql em ordem, uma vez cada, usando a conexão de ADMIN.
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const url = process.env.DATABASE_URL_ADMIN;
if (!url) throw new Error("DATABASE_URL_ADMIN não definido");
const dir = join(dirname(fileURLToPath(import.meta.url)), "..", "prisma", "migrations");

const client = new pg.Client({ connectionString: url });
await client.connect();
await client.query(`CREATE TABLE IF NOT EXISTS _skale_migrations (name TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
const done = new Set((await client.query("SELECT name FROM _skale_migrations")).rows.map((r) => r.name));

for (const name of readdirSync(dir).filter((n) => existsSync(join(dir, n, "migration.sql"))).sort()) {
  if (done.has(name)) { console.log(`= ${name} (já aplicada)`); continue; }
  await client.query("BEGIN");
  try {
    await client.query(readFileSync(join(dir, name, "migration.sql"), "utf8"));
    await client.query("INSERT INTO _skale_migrations(name) VALUES ($1)", [name]);
    await client.query("COMMIT");
    console.log(`+ ${name}`);
  } catch (e) {
    await client.query("ROLLBACK");
    console.error(`Falha em ${name}:`, e.message);
    process.exit(1);
  }
}
await client.end();
