import { Global, Module } from '@nestjs/common'
import { LlmFactory } from './llm.factory'

@Global()
@Module({
  providers: [LlmFactory],
  exports: [LlmFactory],
})
export class LlmModule {}
