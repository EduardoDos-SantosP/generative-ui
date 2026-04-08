import { Provider } from '@nestjs/common'
import { Pool } from 'pg'

export const PG_POOL = Symbol('PG_POOL')

/**
 * Pool Postgres conectado com o role somente-leitura `genui_reader`.
 *
 * Camadas defensivas:
 * - role criado em `db/init/99-create-reader.sql` só tem GRANT SELECT
 * - statement_timeout setado a 10s no role + reaplica via SET LOCAL antes de cada query
 * - max connections baixo (PoC, single-user)
 */
export const pgPoolProvider: Provider = {
  provide: PG_POOL,
  useFactory: (): Pool => {
    const pool = new Pool({
      host: process.env.POSTGRES_HOST ?? 'localhost',
      port: Number(process.env.POSTGRES_PORT ?? 5432),
      database: process.env.POSTGRES_DB ?? 'pagila',
      user: process.env.POSTGRES_USER ?? 'genui_reader',
      password: process.env.POSTGRES_PASSWORD ?? 'genui_reader_pw',
      max: 5,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
    })

    pool.on('error', (err) => {
      // eslint-disable-next-line no-console
      console.error('[pg pool] unexpected error', err)
    })

    return pool
  },
}
