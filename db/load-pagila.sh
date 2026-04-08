#!/usr/bin/env bash
# Carrega o dataset Pagila no Postgres rodando via docker compose.
# Uso: pnpm db:load-pagila  (ou: bash db/load-pagila.sh)
set -euo pipefail

PAGILA_REPO="${PAGILA_REPO:-https://raw.githubusercontent.com/devrimgunduz/pagila/master}"
CONTAINER="${CONTAINER:-generative-ui-postgres}"

if ! docker ps --format '{{.Names}}' | grep -q "^${CONTAINER}$"; then
  echo "ERRO: container '${CONTAINER}' não está rodando. Suba com: pnpm db:up" >&2
  exit 1
fi

echo "[1/3] Baixando schema do Pagila..."
curl -fSL "${PAGILA_REPO}/pagila-schema.sql" \
  | docker exec -i "${CONTAINER}" psql -U postgres -d pagila -v ON_ERROR_STOP=1

echo "[2/3] Baixando dados do Pagila (pode demorar)..."
curl -fSL "${PAGILA_REPO}/pagila-data.sql" \
  | docker exec -i "${CONTAINER}" psql -U postgres -d pagila -v ON_ERROR_STOP=1

echo "[3/3] Reaplicando grants em tabelas recém-criadas para genui_reader..."
docker exec -i "${CONTAINER}" psql -U postgres -d pagila -v ON_ERROR_STOP=1 <<'SQL'
GRANT SELECT ON ALL TABLES IN SCHEMA public TO genui_reader;
GRANT SELECT ON ALL SEQUENCES IN SCHEMA public TO genui_reader;
SQL

echo
echo "OK. Pagila carregado no database 'pagila'."
echo "Sanity check:"
docker exec -i "${CONTAINER}" psql -U genui_reader -d pagila -c "\dt" | head -20
