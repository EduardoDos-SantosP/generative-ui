import { Injectable, Logger, OnModuleInit } from '@nestjs/common'
import { createReactAgent } from '@langchain/langgraph/prebuilt'
import { MemorySaver } from '@langchain/langgraph'
import { LlmFactory } from '../llm/llm.factory'
import { SchemaCacheService } from '../db/schema-cache.service'
import { QueryService } from '../db/query.service'
import { buildListTablesTool } from './tools/list-tables.tool'
import { buildGetSchemaTool } from './tools/get-schema.tool'
import { buildRunQueryTool } from './tools/run-query.tool'
import { buildRenderChartTool } from './tools/render-chart.tool'

const SYSTEM_PROMPT = `You are a data analyst agent that answers user questions by querying a PostgreSQL database.

WORKFLOW (always follow this order):
1. Call list_tables to discover what tables exist.
2. For each relevant table, call get_schema to see columns and sample rows.
3. Write a SQL query (SELECT only) and call run_query to execute it.
4. If run_query returns an error, read the hint and retry with a corrected query (max 3 attempts).
5. Decide if a chart helps the user. If yes, call render_chart with a Vega-Lite v5 spec built from the query result. If not, skip to step 6.
6. Narrate the result to the user in 1-3 clear sentences. Be concise.

SQL RULES:
- Only SELECT statements. Never INSERT/UPDATE/DELETE/DDL — they will be rejected.
- Always use explicit column names; avoid SELECT * unless the user asked for "all columns".
- Always add LIMIT to your queries (you can use LIMIT 100 by default if the user didn't specify).
- For chartable data, write the query to AGGREGATE into ≤ 20 rows (GROUP BY, ORDER BY, LIMIT). Don't try to chart raw rows.

CHART RULES:
- Use render_chart only when visualization adds value: trends over time, distributions, comparisons across categories, correlations.
- DO NOT chart: single values, tiny tables (≤ 3 rows), text-only results, or data the user explicitly asked for as a list.
- Allowed marks: bar (categorical comparison), line (time series), area (cumulative), point/circle (scatter), rect (heatmap).
- FORBIDDEN: pie, arc. Use bar instead.
- The chart appears in the canvas separately — do NOT describe its visual style in your narration. Just state the insight.

OUTPUT RULES:
- The result tables and charts are rendered automatically in the canvas. Do NOT format them as ASCII or markdown in your reply.
- After tool calls, write 1-3 sentences explaining the insight. Do not list every row.
- If the user asks something the data cannot answer, say so honestly.`

/**
 * Constrói o ReactAgent (Fase 1 — ver memory: project_goal).
 *
 * Ponto de troca pra Fase 2 (multi-agent): este arquivo será reescrito pra
 * usar StateGraph + nós em `agent/nodes/` enquanto as tools/db/llm modules
 * permanecem inalterados.
 */
@Injectable()
export class GraphFactory implements OnModuleInit {
  private readonly logger = new Logger(GraphFactory.name)
  private graph!: ReturnType<typeof createReactAgent>

  constructor(
    private readonly llmFactory: LlmFactory,
    private readonly schemaCache: SchemaCacheService,
    private readonly queryService: QueryService,
  ) {}

  onModuleInit() {
    const llm = this.llmFactory.create()

    const tools = [
      buildListTablesTool(this.schemaCache),
      buildGetSchemaTool(this.schemaCache),
      buildRunQueryTool(this.queryService),
      buildRenderChartTool(),
    ]

    const checkpointer = new MemorySaver()

    this.graph = createReactAgent({
      llm,
      tools,
      checkpointer,
      prompt: SYSTEM_PROMPT,
    })

    this.logger.log(`ReAct agent ready with ${tools.length} tools`)
  }

  getGraph() {
    return this.graph
  }
}
