import { Inject, Injectable, Logger } from '@nestjs/common'
import { Pool } from 'pg'
import { PG_POOL } from './pool.provider'

interface CachedSchema {
  ddl: string
  sample: Record<string, unknown>[]
  fetchedAt: number
}

interface CachedTableList {
  tables: string[]
  fetchedAt: number
}

/**
 * Cache singleton de schema do Postgres. TTL configurável (default 10min).
 *
 * Razão de existir fora do estado do graph (memory: project_goal):
 * - schema é por-DB, não por-conversa — cachear no thread state desperdiça
 * - schemas reais têm 50KB+ e poluiriam checkpoints e context window
 */
@Injectable()
export class SchemaCacheService {
  private readonly logger = new Logger(SchemaCacheService.name)
  private readonly ttlMs = 10 * 60 * 1000

  private tableListCache: CachedTableList | null = null
  private readonly schemaCache = new Map<string, CachedSchema>()

  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  async listTables(): Promise<string[]> {
    const now = Date.now()
    if (this.tableListCache && now - this.tableListCache.fetchedAt < this.ttlMs) {
      return this.tableListCache.tables
    }

    const result = await this.pool.query<{ table_name: string }>(
      `SELECT table_name
       FROM information_schema.tables
       WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
       ORDER BY table_name`,
    )

    const tables = result.rows.map((r) => r.table_name)
    this.tableListCache = { tables, fetchedAt: now }
    this.logger.log(`Cached ${tables.length} tables from public schema`)
    return tables
  }

  async getSchema(tableName: string): Promise<{ ddl: string; sample: Record<string, unknown>[] }> {
    const now = Date.now()
    const cached = this.schemaCache.get(tableName)
    if (cached && now - cached.fetchedAt < this.ttlMs) {
      return { ddl: cached.ddl, sample: cached.sample }
    }

    // Validação básica: só letras, números, underscore — evita SQL injection no nome
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(tableName)) {
      throw new Error(`Invalid table name: ${tableName}`)
    }

    // Verifica que a tabela existe (e está no schema public)
    const tables = await this.listTables()
    if (!tables.includes(tableName)) {
      throw new Error(`Table not found: ${tableName}`)
    }

    // DDL via information_schema
    const colsResult = await this.pool.query<{
      column_name: string
      data_type: string
      is_nullable: string
      column_default: string | null
    }>(
      `SELECT column_name, data_type, is_nullable, column_default
       FROM information_schema.columns
       WHERE table_schema = 'public' AND table_name = $1
       ORDER BY ordinal_position`,
      [tableName],
    )

    const ddlLines = colsResult.rows.map((c) => {
      const nullable = c.is_nullable === 'YES' ? '' : ' NOT NULL'
      const def = c.column_default ? ` DEFAULT ${c.column_default}` : ''
      return `  ${c.column_name} ${c.data_type}${nullable}${def}`
    })
    const ddl = `CREATE TABLE ${tableName} (\n${ddlLines.join(',\n')}\n);`

    // Amostra de 3 linhas (nome de tabela já validado por regex acima)
    const sampleResult = await this.pool.query<Record<string, unknown>>(
      `SELECT * FROM "${tableName}" LIMIT 3`,
    )

    const entry: CachedSchema = {
      ddl,
      sample: sampleResult.rows,
      fetchedAt: now,
    }
    this.schemaCache.set(tableName, entry)
    return { ddl, sample: sampleResult.rows }
  }

  /** Invalida o cache (útil em testes ou após uma migration manual). */
  invalidate() {
    this.tableListCache = null
    this.schemaCache.clear()
  }
}
