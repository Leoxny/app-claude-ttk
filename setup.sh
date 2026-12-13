#!/usr/bin/env bash
# Prepara tudo: .env, dependências, migrations, client Prisma e seed. Idempotente.
set -euo pipefail
cd "$(dirname "$0")/.."

DB_HOST="${DB_HOST:-localhost}"
if [ ! -f .env ]; then
  ADMIN_PASS="$(openssl rand -base64 12 | tr -d '/+=')"
  cat > .env <<ENV
DATABASE_URL_ADMIN="postgresql://skale:skale@${DB_HOST}:5432/skale"
DATABASE_URL="postgresql://skale_app:skale_app@${DB_HOST}:5432/skale"
REDIS_URL="redis://${REDIS_HOST:-localhost}:6379"
AUTH_SECRET="$(openssl rand -base64 32)"
ENCRYPTION_KEY="$(openssl rand -base64 32)"
AUTH_TRUST_HOST=true
SEED_ADMIN_EMAIL="admin@skale.local"
SEED_ADMIN_PASSWORD="${ADMIN_PASS}"
ENV
  echo "Criado .env com segredos novos."
fi
cp .env apps/web/.env.local
set -a; . ./.env; set +a

pnpm install
for i in $(seq 1 30); do node -e "require('net').connect(5432,'${DB_HOST}').on('connect',()=>process.exit(0)).on('error',()=>process.exit(1))" && break || sleep 2; done
pnpm db:migrate
pnpm --filter @skale/db generate
pnpm db:seed
echo
echo "=============================================="
echo " Skale pronto. Login: ${SEED_ADMIN_EMAIL}"
echo " Senha: ${SEED_ADMIN_PASSWORD}"
echo " Inicie com: pnpm dev"
echo "=============================================="
