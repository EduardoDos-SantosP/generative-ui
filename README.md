# generative-ui

Chat **text-to-SQL** com **generative UI**: o usuário pergunta em linguagem natural, um agente LLM consulta um Postgres real e responde com partes ricas (tabelas, gráficos Vega-Lite, markdown) renderizadas dinamicamente no front.

> Status: **PoC**. Arquitetura single-agent com LangGraph, com migração planejada para multi-agent.

## Stack

- **Backend:** NestJS 10 (adapter Express) + LangGraph TS + Vercel AI SDK
- **Frontend:** Vue 3 + Vite + `@ai-sdk/vue` + TanStack Table + Vega-Lite
- **Shared:** pacote `@generative-ui/shared` com schemas Zod das *parts*
- **LLM:** OpenAI por padrão (`gpt-4.1`), com fallback para Anthropic e Google via factory
- **Monorepo:** pnpm workspaces

## Layout

```
packages/
  backend/    NestJS + LangGraph (agent, tools, chat stream, llm factory)
  frontend/   Vue 3 (chat panel, canvas, part registry)
  shared/     tipos e schemas Zod compartilhados
db/
  init/       SQL de bootstrap (cria role read-only genui_reader)
  load-pagila.sh
docker-compose.yml
```

### Backend — pontos de entrada

- `packages/backend/src/main.ts` — bootstrap Nest
- `packages/backend/src/agent/graph.factory.ts` — montagem do grafo LangGraph
- `packages/backend/src/agent/tools/` — `list-tables`, `get-schema`, `run-query`, `render-chart`
- `packages/backend/src/llm/` — factory de provider LLM
- `packages/backend/src/chat/` — endpoint de streaming compatível com AI SDK

### Frontend — pontos de entrada

- `packages/frontend/src/components/Workspace.vue` — layout chat + canvas
- `packages/frontend/src/components/parts/` — renderers por tipo de part
- `packages/frontend/src/registry/part-registry.ts` — mapa `type → component`

## Pré-requisitos

- Node.js >= 20
- pnpm >= 10
- Docker (para o Postgres)
- Uma API key de LLM (OpenAI por padrão)

## Setup

```bash
# 1. instalar dependências
pnpm install

# 2. variáveis de ambiente
cp .env.example .env
# edite .env e preencha OPENAI_API_KEY

# 3. subir o Postgres
pnpm db:up

# 4. carregar o schema/dados Pagila
pnpm db:load-pagila
```

O script de init em `db/init/99-create-reader.sql` cria a role **read-only** `genui_reader`, usada pelo agente para executar as queries — o LLM nunca recebe credenciais com permissão de escrita.

## Rodando

Em dois terminais:

```bash
pnpm dev:backend     # Nest em http://localhost:3000
pnpm dev:frontend    # Vite em http://localhost:5173
```

## Variáveis de ambiente

| Variável | Default | Descrição |
|---|---|---|
| `LLM_PROVIDER` | `openai` | `openai` \| `anthropic` \| `google` |
| `OPENAI_API_KEY` | — | obrigatório quando provider = openai |
| `OPENAI_MODEL` | `gpt-4.1` | modelo OpenAI |
| `ANTHROPIC_API_KEY` / `ANTHROPIC_MODEL` | — / `claude-sonnet-4-6` | fallback |
| `GOOGLE_API_KEY` / `GOOGLE_MODEL` | — / `gemini-2.0-flash` | fallback |
| `POSTGRES_HOST` | `localhost` | |
| `POSTGRES_PORT` | `5432` | |
| `POSTGRES_DB` | `pagila` | |
| `POSTGRES_USER` | `genui_reader` | role read-only |
| `POSTGRES_PASSWORD` | `genui_reader_pw` | |
| `BACKEND_PORT` | `3000` | |
| `VITE_BACKEND_URL` | `http://localhost:3000` | usado pelo front |

## Como funciona

1. O front envia a pergunta via `@ai-sdk/vue` para o endpoint de chat do backend.
2. O backend instancia um grafo LangGraph com as tools de DB:
   - `list-tables` → lista tabelas disponíveis
   - `get-schema` → descreve colunas/tipos de uma tabela
   - `run-query` → executa SQL read-only (resultado **truncado a 20 linhas** no contexto do LLM)
   - `render-chart` → produz uma spec Vega-Lite
3. O modelo decide quais tools chamar, monta a resposta final como uma sequência de **parts** tipadas (validadas por Zod no `shared`) e faz stream pro front.
4. O `part-registry` no front mapeia cada `type` para um componente Vue (tabela, gráfico, markdown, etc).

## Scripts úteis

| Script | O que faz |
|---|---|
| `pnpm dev:backend` | Nest em watch mode |
| `pnpm dev:frontend` | Vite dev server |
| `pnpm build` | build recursivo de todos os pacotes |
| `pnpm lint` | lint recursivo |
| `pnpm db:up` / `pnpm db:down` | sobe/derruba o Postgres |
| `pnpm db:logs` | tail dos logs do Postgres |
| `pnpm db:load-pagila` | baixa e carrega o dataset Pagila |
