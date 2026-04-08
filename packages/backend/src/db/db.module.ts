import { Module, Global } from '@nestjs/common'
import { PG_POOL, pgPoolProvider } from './pool.provider'
import { SchemaCacheService } from './schema-cache.service'
import { QueryService } from './query.service'

@Global()
@Module({
  providers: [pgPoolProvider, SchemaCacheService, QueryService],
  exports: [PG_POOL, SchemaCacheService, QueryService],
})
export class DbModule {}
