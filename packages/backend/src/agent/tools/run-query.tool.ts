import { tool } from '@langchain/core/tools'
import { z } from 'zod'
import { dispatchCustomEvent } from '@langchain/core/callbacks/dispatch'
import { randomUUID } from 'node:crypto'
import { QueryService } from '../../db/query.service'
import type { DataSqlPart, DataTablePart } from '@generative-ui/shared'

/** Limite de linhas que o LLM vê no contexto (memory: result_truncation). */
const LLM_ROW_LIMIT = 20

/**
 * Tool: executa uma query SELECT/WITH com guardrails determinísticos.
 *
 * Side effects de UI (via custom events que o stream adapter traduz pra `data-*` parts):
 * - emite `sql-generated` ANTES de executar (pra UI mostrar o SQL imediatamente)
 * - emite `query-result` DEPOIS de executar (pra UI montar a tabela completa)
 *
 * O ToolMessage retornado ao LLM é truncado a 20 linhas (memory: result_truncation),
 * mas a UI recebe o resultado completo via custom event separado.
 */
export function buildRunQueryTool(queries: QueryService) {
  return tool(
    async ({ sql }: { sql: string }) => {
      // 1. Emite o SQL pro front antes de executar (visibilidade imediata)
      const sqlPartId = randomUUID()
      const sqlPart: DataSqlPart = {
        type: 'data-sql',
        id: sqlPartId,
        data: { query: sql },
      }
      await dispatchCustomEvent('ui-data-part', sqlPart)

      // 2. Executa com guardrails (whitelist + LIMIT + EXPLAIN + statement_timeout)
      let result
      try {
        result = await queries.runSelect(sql)
      } catch (err) {
        const message = (err as Error).message
        // Retorna erro estruturado pro LLM corrigir e re-chamar a tool (self-correction loop)
        return JSON.stringify({
          error: message,
          hint: 'Review the SQL: only SELECT/WITH are allowed, no semicolons in the middle, all referenced columns/tables must exist. Try again with a corrected query.',
        })
      }

      // 3. Emite o resultado completo pra UI montar a tabela
      const tablePartId = randomUUID()
      const tablePart: DataTablePart = {
        type: 'data-table',
        id: tablePartId,
        data: {
          columns: result.columns,
          rows: result.rows,
          rowCount: result.rowCount,
          truncatedForLlm: result.rows.length > LLM_ROW_LIMIT,
        },
      }
      await dispatchCustomEvent('ui-data-part', tablePart)

      // 4. Retorna ao LLM uma versão TRUNCADA pro raciocínio (não estoura tokens)
      const llmRows = result.rows.slice(0, LLM_ROW_LIMIT)
      const summary = {
        rowCount: result.rowCount,
        columns: result.columns.map((c) => `${c.name}:${c.type}`),
        rows: llmRows,
        truncated: result.rows.length > LLM_ROW_LIMIT,
      }
      return JSON.stringify(summary)
    },
    {
      name: 'run_query',
      description: [
        'Executes a SQL SELECT (or WITH ... SELECT) query against the Postgres database and returns the result.',
        'Only SELECT statements are allowed — INSERT/UPDATE/DELETE/DDL are rejected.',
        'A LIMIT 500 is automatically injected if you do not specify one.',
        'On error, you will receive a JSON {error, hint} — read it and retry with a corrected query.',
        'After receiving results, narrate them in natural language for the user. The table is automatically rendered in the UI separately.',
      ].join(' '),
      schema: z.object({
        sql: z.string().describe('A valid PostgreSQL SELECT query'),
      }),
    },
  )
}
