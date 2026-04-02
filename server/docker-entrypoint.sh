#!/bin/sh
set -e

echo "[entrypoint] Applying Prisma migrations (migrate deploy)..."
npx prisma migrate deploy

if [ "${RUN_DB_SEED:-false}" = "true" ]; then
  echo "[entrypoint] RUN_DB_SEED=true — running seed..."
  node dist/scripts/seed.js
fi

echo "[entrypoint] Starting application..."
exec "$@"
