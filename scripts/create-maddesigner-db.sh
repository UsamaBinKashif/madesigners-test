#!/usr/bin/env bash
set -euo pipefail

CONTAINER="${1:-floor_nexus_postgres}"
PGUSER="${2:-${POSTGRES_USER:-postgres}}"

if ! docker ps --format '{{.Names}}' | grep -qx "$CONTAINER"; then
  echo "Error: container '$CONTAINER' is not running." >&2
  echo "Start it first, or pass the correct name: $0 <container> [user]" >&2
  exit 1
fi

echo "Using container: $CONTAINER, user: $PGUSER"

exists="$(docker exec -i "$CONTAINER" psql -U "$PGUSER" -d postgres -tAc \
  "SELECT 1 FROM pg_database WHERE datname = 'maddesigner'" | tr -d '[:space:]')"

if [[ "$exists" == "1" ]]; then
  echo "Database 'maddesigner' already exists — nothing to do."
  exit 0
fi

docker exec -i "$CONTAINER" psql -U "$PGUSER" -d postgres -c 'CREATE DATABASE maddesigner;'
echo "Created database maddesigner."
