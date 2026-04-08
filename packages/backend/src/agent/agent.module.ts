import { Module } from '@nestjs/common'
import { LlmModule } from '../llm/llm.module'
import { GraphFactory } from './graph.factory'

@Module({
  imports: [LlmModule],
  providers: [GraphFactory],
  exports: [GraphFactory],
})
export class AgentModule {}
