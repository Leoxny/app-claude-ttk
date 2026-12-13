-- Fase 1: fundação. Tabelas + isolamento por loja via Row Level Security.

CREATE TYPE "StoreStatus" AS ENUM ('ACTIVE', 'PAUSED', 'ARCHIVED');
CREATE TYPE "ConnectionStatus" AS ENUM ('PENDING', 'CONNECTED', 'EXPIRED', 'REVOKED', 'ERROR');
CREATE TYPE "StoreRole" AS ENUM ('OWNER', 'MANAGER', 'VIEWER');

CREATE TABLE "User" (
  "id" TEXT PRIMARY KEY,
  "email" TEXT NOT NULL,
  "name" TEXT,
  "passwordHash" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

CREATE TABLE "Store" (
  "id" TEXT PRIMARY KEY,
  "ownerId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "name" TEXT NOT NULL,
  "logoUrl" TEXT,
  "description" TEXT,
  "region" TEXT NOT NULL DEFAULT 'BR',
  "currency" TEXT NOT NULL DEFAULT 'BRL',
  "status" "StoreStatus" NOT NULL DEFAULT 'ACTIVE',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE INDEX "Store_ownerId_idx" ON "Store"("ownerId");

CREATE TABLE "StorePermission" (
  "id" TEXT PRIMARY KEY,
  "storeId" TEXT NOT NULL REFERENCES "Store"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "role" "StoreRole" NOT NULL DEFAULT 'VIEWER',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX "StorePermission_storeId_userId_key" ON "StorePermission"("storeId", "userId");
CREATE INDEX "StorePermission_userId_idx" ON "StorePermission"("userId");

CREATE TABLE "StoreConnection" (
  "id" TEXT PRIMARY KEY,
  "storeId" TEXT NOT NULL REFERENCES "Store"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "provider" TEXT NOT NULL,
  "externalShopId" TEXT,
  "region" TEXT,
  "scopes" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "accessTokenEnc" BYTEA,
  "refreshTokenEnc" BYTEA,
  "expiresAt" TIMESTAMP(3),
  "status" "ConnectionStatus" NOT NULL DEFAULT 'PENDING',
  "statusReason" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE UNIQUE INDEX "StoreConnection_storeId_provider_externalShopId_key" ON "StoreConnection"("storeId", "provider", "externalShopId");
CREATE INDEX "StoreConnection_storeId_status_idx" ON "StoreConnection"("storeId", "status");

CREATE TABLE "AuditLog" (
  "id" TEXT PRIMARY KEY,
  "storeId" TEXT REFERENCES "Store"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  "userId" TEXT REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  "action" TEXT NOT NULL,
  "entity" TEXT,
  "entityId" TEXT,
  "meta" JSONB,
  "ip" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "AuditLog_storeId_createdAt_idx" ON "AuditLog"("storeId", "createdAt");
CREATE INDEX "AuditLog_userId_createdAt_idx" ON "AuditLog"("userId", "createdAt");

-- ---------------------------------------------------------------------------
-- Role da aplicação: sem BYPASSRLS, sem donos de tabela. É quem o Next.js usa.
-- (a senha vem do ambiente na hora de provisionar; aqui só o valor de dev)
-- ---------------------------------------------------------------------------
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'skale_app') THEN
    CREATE ROLE skale_app LOGIN PASSWORD 'skale_app' NOSUPERUSER NOBYPASSRLS;
  END IF;
END $$;

GRANT USAGE ON SCHEMA public TO skale_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO skale_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO skale_app;

-- Helpers: contexto da requisição, definido com SET LOCAL dentro de uma transação.
CREATE FUNCTION app_store_id() RETURNS TEXT LANGUAGE sql STABLE AS
  $$ SELECT NULLIF(current_setting('app.store_id', true), '') $$;
CREATE FUNCTION app_user_id() RETURNS TEXT LANGUAGE sql STABLE AS
  $$ SELECT NULLIF(current_setting('app.user_id', true), '') $$;

ALTER TABLE "StorePermission" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "StorePermission" FORCE ROW LEVEL SECURITY;
CREATE POLICY perm_rw ON "StorePermission"
  USING ("userId" = app_user_id() OR "storeId" = app_store_id())
  WITH CHECK ("storeId" = app_store_id());

ALTER TABLE "Store" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Store" FORCE ROW LEVEL SECURITY;
-- Uma loja é visível se é a loja ativa, se o usuário é o dono ou se tem permissão nela.
CREATE POLICY store_rw ON "Store"
  USING (
    "id" = app_store_id()
    OR "ownerId" = app_user_id()
    OR EXISTS (SELECT 1 FROM "StorePermission" p WHERE p."storeId" = "Store"."id" AND p."userId" = app_user_id())
  )
  WITH CHECK ("ownerId" = app_user_id());

ALTER TABLE "StoreConnection" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "StoreConnection" FORCE ROW LEVEL SECURITY;
CREATE POLICY conn_rw ON "StoreConnection"
  USING ("storeId" = app_store_id()) WITH CHECK ("storeId" = app_store_id());

ALTER TABLE "AuditLog" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AuditLog" FORCE ROW LEVEL SECURITY;
CREATE POLICY audit_sel ON "AuditLog" FOR SELECT USING ("storeId" = app_store_id());
CREATE POLICY audit_ins ON "AuditLog" FOR INSERT
  WITH CHECK ("storeId" = app_store_id() OR ("storeId" IS NULL AND "userId" = app_user_id()));
-- Auditoria é append-only: sem UPDATE/DELETE para a role da aplicação.
REVOKE UPDATE, DELETE ON "AuditLog" FROM skale_app;
