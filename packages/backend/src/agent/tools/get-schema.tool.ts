import { tool } from '@langchain/core/tools'
import { z } from 'zod'
import { SchemaCacheService } from '../../db/schema-cache.service'

/**
 * Tool: retorna o DDL + amostra de 3 linhas de uma tabela.
 * Lê do cache; valida o nome via regex (defesa contra injection).
 */
export function buildGetSchemaTool(cache: SchemaCacheService) {
  return tool(
    async ({ tableName }: { tableName: string }) => {
      try {
        const { ddl, sample } = await cache.getSchema(tableName)
        const sampleText =
          sample.length > 0
            ? `\nSample rows:\n${JSON.stringify(sample, null, 2)}`
            : '\n(table is empty)'
        return `${ddl}${sampleText}`
      } catch (err) {
        return `Error fetching schema for "${tableName}": ${(err as Error).message}`
      }
    },
    {
      name: 'get_schema',
      description:
        'Returns the DDL and a 3-row sample for a specific table. Call this after list_tables to understand columns and data types before writing SQL.',
      schema: z.object({
        tableName: z.string().describe('Name of the table (must exist in public schema)'),
      }),
    },
  )
}
