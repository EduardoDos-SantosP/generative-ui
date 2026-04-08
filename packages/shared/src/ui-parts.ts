import { z } from 'zod'

/**
 * Contratos Zod dos `data-*` parts customizados que trafegam pelo
 * Data Stream Protocol do Vercel AI SDK entre o backend e o frontend Vue.
 *
 * Backend valida na saída (em `stream.adapter.ts`).
 * Frontend valida na entrada (no `PartRenderer.vue`).
 *
 * Refator de campo é um único lugar.
 */

/** Bloco de SQL gerado pelo agente, exibido pro usuário de forma transparente. */
export const DataSqlPart = z.object({
  type: z.literal('data-sql'),
  id: z.string(),
  data: z.object({
    query: z.string(),
  }),
})
export type DataSqlPart = z.infer<typeof DataSqlPart>

/** Resultado tabular de uma query, completo (não-truncado) — pra renderizar tabela paginada. */
export const DataTablePart = z.object({
  type: z.literal('data-table'),
  id: z.string(),
  data: z.object({
    columns: z.array(
      z.object({
        name: z.string(),
        type: z.string(),
      }),
    ),
    rows: z.array(z.record(z.unknown())),
    /** True quando o LLM viu menos linhas do que a tabela contém de fato. Não afeta o front. */
    truncatedForLlm: z.boolean(),
    /** Total de linhas no resultado real (não no contexto do LLM). */
    rowCount: z.number().int().nonnegative(),
  }),
})
export type DataTablePart = z.infer<typeof DataTablePart>

/** Spec Vega-Lite que o front renderiza via vega-embed. */
export const DataChartPart = z.object({
  type: z.literal('data-chart'),
  id: z.string(),
  data: z.object({
    /** Vega-Lite v5 spec — validado no backend antes de emitir. */
    spec: z.record(z.unknown()),
  }),
})
export type DataChartPart = z.infer<typeof DataChartPart>

/** União discriminada de todos os parts customizados. */
export const UIDataPart = z.discriminatedUnion('type', [
  DataSqlPart,
  DataTablePart,
  DataChartPart,
])
export type UIDataPart = z.infer<typeof UIDataPart>

/** Helper: extrai apenas os strings de tipo (`'data-sql' | 'data-table' | 'data-chart'`). */
export type UIDataPartType = UIDataPart['type']
