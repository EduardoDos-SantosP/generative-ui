import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { HealthController } from './health.controller'
import { DbModule } from './db/db.module'
import { LlmModule } from './llm/llm.module'
import { AgentModule } from './agent/agent.module'
import { ChatModule } from './chat/chat.module'

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      // Carrega .env do root do monorepo
      envFilePath: ['../../.env', '.env'],
    }),
    DbModule,
    LlmModule,
    AgentModule,
    ChatModule,
  ],
  controllers: [HealthController],
  providers: [],
})
export class AppModule {}
