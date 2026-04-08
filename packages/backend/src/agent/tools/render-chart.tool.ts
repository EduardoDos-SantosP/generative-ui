import { tool } from '@langchain/core/tools'
import { z } from 'zod'
import { dispatchCustomEvent } from '@langchain/core/callbacks/dispatch'
import { randomUUID } from 'node:crypto'
import { compile, type TopLevelSpec } from 'vega-lite'
import type { DataChartPart } from '@generative-ui/shared'

/**
 * Tool: renderiza um gráfico Vega-Lite no canvas do frontend.
 *
 * Pipeline:
 * 1. Tenta compilar o spec via `vega-lite/compile()` — captura erros sintáticos.
 * 2. Bloqueia explicitamente pie/arc (pie chart é quase sempre ruim).
 * 3. Em sucesso, emite custom event `ui-data-part` com a spec — o
 *    `stream.adapter.ts` traduz pra `data-chart` part na resposta.
 * 4. Retorna ao LLM uma confirmação curta pra que ele narre o gráfico.
 *
 * Em erro, retorna `{error, hint}` pro ReAct loop reescrever o spec.
 */
export function buildRenderChartTool() {
  return tool(
    async ({ spec }: { spec: Record<string, unknown> }) => {
      // 1. Validação sintática via compile
      try {
        compile(spec as unknown as TopLevelSpec)
      } catch (err) {
        return JSON.stringify({
          error: `Invalid Vega-Lite spec: ${(err as Error).message}`,
          hint: 'Check your spec against Vega-Lite v5 schema. Common issues: missing $schema, wrong mark type, missing encoding fields, data.values must be an array of objects.',
        })
      }

      // 2. Blacklist pie/arc
      const mark = spec.mark
      const markType = typeof mark === 'string' ? mark : (mark as { type?: string } | undefined)?.type
      if (markType === 'arc' || markType === 'pie') {
        return JSON.stringify({
          error: 'Pie/arc charts are not allowed.',
          hint: 'Use bar (categorical comparison), line (time series), area (cumulative), point/circle (scatter), or rect (heatmap) instead.',
        })
      }

      // 3. Emite o gráfico pro canvas
      const partId = randomUUID()
      const chartPart: DataChartPart = {
        type: 'data-chart',
        id: partId,
        data: { spec },
      }
      await dispatchCustomEvent('ui-data-part', chartPart)

      // 4. Confirmação curta pro LLM continuar o raciocínio
      return JSON.stringify({
        ok: true,
        message: 'Chart rendered in the canvas. Now narrate in 1-2 sentences what it shows.',
      })
    },
    {
      name: 'render_chart',
      description: [
        'Renders a Vega-Lite v5 chart in the user-facing canvas. Use this AFTER running a SQL query when a visualization helps the user understand the result.',
        'The spec must be a complete Vega-Lite v5 object with $schema, data.values (inline array of row objects), mark, and encoding.',
        'Allowed marks: bar (categorical comparison), line (time series), area (cumulative), point/circle (scatter), rect (heatmap). PIE/ARC are FORBIDDEN.',
        'Best practice: keep data.values to ≤ 20 rows by aggregating in SQL first. Do not pass raw row dumps.',
        'Do NOT call render_chart for results that are a single value, a tiny table (≤ 3 rows), or text-only data — narrate them directly instead.',
      ].join(' '),
      schema: z.object({
        spec: z
          .record(z.unknown())
          .describe(
            'Complete Vega-Lite v5 spec. Example: {"$schema":"https://vega.github.io/schema/vega-lite/v5.json","data":{"values":[{"cat":"A","n":10},{"cat":"B","n":20}]},"mark":"bar","encoding":{"x":{"field":"cat","type":"nominal"},"y":{"field":"n","type":"quantitative"}}}',
          ),
      }),
    },
  )
}
