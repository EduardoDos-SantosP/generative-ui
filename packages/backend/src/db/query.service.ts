import { Inject, Injectable, Logger } from '@nestjs/common'
import { Pool } from 'pg'
import { PG_POOL } from './pool.provider'

export interface QueryResult {
  columns: Array<{ name: string; type: string }>
  rows: Record<string, unknown>[]
  rowCount: number
}

/**
 * Executor de queries com guardrails determinísticos.
 *
 * Camadas de defesa (memory: backend_stack + result_truncation):
 * 1. Whitelist: só `SELECT` ou `WITH ... SELECT`
 * 2. Rejeita `;` múltiplos (anti-piggyback)
 * 3. Injeta `LIMIT 500` se ausente
 * 4. EXPLAIN antes de executar (pega erro de coluna sem tocar o dado)
 * 5. statement_timeout via SET LOCAL na transação
 * 6. Role do banco já é somente-leitura (defense in depth)
 */
@Injectable()
export class QueryService {
  private readonly logger = new Logger(QueryService.name)
  private readonly DEFAULT_LIMIT = 500
  private readonly STATEMENT_TIMEOUT_MS = 10_000

  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  /**
   * Valida e executa uma query SELECT/WITH. Joga `Error` em qualquer falha
   * — o caller (tool do agente) traduz pra ToolMessage no formato `{error, hint}`.
   */
  async runSelect(rawSql: string): Promise<QueryResult> {
    const sql = this.validate(rawSql)
    const sqlWithLimit = this.injectLimit(sql)

    const client = await this.pool.connect()
    try {
      await client.query(`SET LOCAL statement_timeout = ${this.STATEMENT_TIMEOUT_MS}`)

      // Plan check primeiro — captura erros de coluna/tabela sem ler dados
      try {
        await client.query(`EXPLAIN ${sqlWithLimit}`)
      } catch (planErr) {
        const msg = (planErr as Error).message
        throw new Error(`Plan check failed: ${msg}`)
      }

      const result = await client.query(sqlWithLimit)

      const columns = result.fields.map((f) => ({
        name: f.name,
        // pg type OIDs são opacos, mas o nome é o que interessa pro frontend.
        // 'unknown' é placeholder; em prod se usa um lookup de pg_type.
        type: pgTypeName(f.dataTypeID),
      }))

      return {
        columns,
        rows: result.rows,
        rowCount: result.rowCount ?? result.rows.length,
      }
    } finally {
      client.release()
    }
  }

  /**
   * Valida o SQL e retorna a versão limpa. Joga Error se rejeitado.
   * IMPORTANTE: a única operação permitida é SELECT (com ou sem CTE).
   */
  private validate(rawSql: string): string {
    const trimmed = rawSql.trim().replace(/;\s*$/, '')
    if (!trimmed) {
      throw new Error('Empty SQL')
    }

    // Anti-piggyback: rejeita `;` no meio (após o trim do trailing já)
    if (trimmed.includes(';')) {
      throw new Error('Multiple statements not allowed (no `;` in the middle)')
    }

    // Whitelist de keyword inicial — case insensitive, ignora espaços e comentários simples
    const noLeadingComments = trimmed.replace(/^(\s|--[^\n]*\n|\/\*[\s\S]*?\*\/)*/g, '')
    const firstWord = noLeadingComments.split(/\s+/)[0]?.toUpperCase() ?? ''
    if (firstWord !== 'SELECT' && firstWord !== 'WITH') {
      throw new Error(`Only SELECT and WITH statements are allowed (got: ${firstWord})`)
    }

    // Blacklist de palavras-chave proibidas (defense in depth, role já bloqueia)
    const forbidden = /\b(INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|TRUNCATE|GRANT|REVOKE|COPY)\b/i
    if (forbidden.test(noLeadingComments)) {
      throw new Error('Forbidden keyword in query')
    }

    return trimmed
  }

  /**
   * Injeta LIMIT 500 se a query não tiver LIMIT. Heurística simples mas suficiente
   * pra PoC — em produção usa um parser SQL real (pg-query-parser).
   */
  private injectLimit(sql: string): string {
    if (/\bLIMIT\s+\d+/i.test(sql)) {
      return sql
    }
    return `${sql}\nLIMIT ${this.DEFAULT_LIMIT}`
  }
}

/** Mapeamento mínimo de OIDs do Postgres pra nomes de tipo amigáveis. */
function pgTypeName(oid: number): string {
  const map: Record<number, string> = {
    16: 'bool',
    20: 'int8',
    21: 'int2',
    23: 'int4',
    25: 'text',
    700: 'float4',
    701: 'float8',
    1043: 'varchar',
    1082: 'date',
    1114: 'timestamp',
    1184: 'timestamptz',
    1700: 'numeric',
    2950: 'uuid',
    3802: 'jsonb',
    114: 'json',
  }
  return map[oid] ?? `oid:${oid}`
}
