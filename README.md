# Skale

Plataforma própria para gerenciar várias lojas TikTok Shop. Estado atual: **Fase 1 (fundação)**.

## Rodar no navegador (GitHub Codespaces, sem instalar nada)
1. Suba esta pasta para um repositório **privado** no GitHub.
2. No repositório: **Code > Codespaces > Create codespace on main**.
3. Aguarde a criação (~3 min). O ambiente sobe Postgres, Redis e MinIO, aplica as migrations e cria o admin.
4. A senha do admin aparece no terminal de criação (também fica em `.env`, variável `SEED_ADMIN_PASSWORD`).
5. O preview abre sozinho pela aba **Portas** (porta 3000). Se não abrir, clique no ícone de globo ao lado da porta 3000.
6. Se o servidor não estiver rodando: `pnpm dev -H 0.0.0.0`.

## Rodar em desenvolvimento (máquina local)
```bash
cp .env.example .env            # preencha AUTH_SECRET e ENCRYPTION_KEY (openssl rand -base64 32)
cp .env apps/web/.env.local
docker compose up -d            # postgres, redis, minio
pnpm install
pnpm db:migrate               # aplica o SQL versionado (inclui RLS), uma vez cada
pnpm --filter @skale/db generate
SEED_ADMIN_PASSWORD='uma-senha-forte' pnpm db:seed
pnpm dev                        # http://localhost:3000
pnpm test                       # exige o banco skale_test (veja packages/core/vitest.config.ts)
```
Em produção, troque as senhas das roles `skale` e `skale_app`, e rode a aplicação **sempre** com `skale_app`.

## Como o isolamento funciona
1. Toda rota/ação acessa dados de loja só via `withStore(prisma, userId, storeId, fn, { minRole })`.
2. `withStore` valida o papel (OWNER / MANAGER / VIEWER) e abre uma transação com `app.user_id` e `app.store_id`.
3. O PostgreSQL aplica Row Level Security (`FORCE`) para a role `skale_app`: mesmo um bug na aplicação não lê nem grava linhas de outra loja.
4. Tokens e credenciais: AES-256-GCM, com `storeId:provedor` como AAD (o blob de uma loja não decifra em outra).
