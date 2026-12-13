-- Registros de auditoria sem loja (ex.: criação de loja) ficam visíveis ao próprio autor.
DROP POLICY audit_sel ON "AuditLog";
CREATE POLICY audit_sel ON "AuditLog" FOR SELECT
  USING ("storeId" = app_store_id() OR ("storeId" IS NULL AND "userId" = app_user_id()));
