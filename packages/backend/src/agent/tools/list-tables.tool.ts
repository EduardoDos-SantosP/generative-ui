import { tool } from '@langchain/core/tools'
import { z } from 'zod'
import { SchemaCacheService } from '../../db/schema-cache.service'

/**
 * Tool: lista todas as tabelas do schema `public`.
 * Lê do cache singleton (`SchemaCacheService`) — não toca o DB se já cacheado.
 *
 * Reusada na Fase 2 dentro do `schema_agent`.
 */
export function buildListTablesTool(cache: SchemaCacheService) {
  return tool(
    async () => {
      const tables = await cache.listTables()
      if (tables.length === 0) {
        return 'No tables found in the public schema.'
      }
      return `Tables in public schema:\n${tables.map((t) => `- ${t}`).join('\n')}`
    },
    {
      name: 'list_tables',
      description:
        'Lists all tables available in the public schema. Always call this first to discover what data exists before attempting to query.',
      schema: z.object({}),
    },
  )
}
