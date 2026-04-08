import { Injectable, Logger } from '@nestjs/common'
import type { BaseChatModel } from '@langchain/core/language_models/chat_models'
import { ChatOpenAI } from '@langchain/openai'
import { ChatAnthropic } from '@langchain/anthropic'
import { ChatGoogleGenerativeAI } from '@langchain/google-genai'

export type LlmProvider = 'openai' | 'anthropic' | 'google'

/**
 * Factory que abstrai provedores de LLM atrás de uma interface comum (`BaseChatModel`).
 *
 * Default: OpenAI (memory: llm_default).
 *
 * Na Fase 2 (multi-agent) este método ganhará um parâmetro `purpose` pra usar
 * modelos diferentes por nó (router barato, sql_agent forte, narrator barato).
 */
@Injectable()
export class LlmFactory {
  private readonly logger = new Logger(LlmFactory.name)

  create(): BaseChatModel {
    const provider = (process.env.LLM_PROVIDER ?? 'openai').toLowerCase() as LlmProvider

    switch (provider) {
      case 'openai':
        return this.createOpenAI()
      case 'anthropic':
        return this.createAnthropic()
      case 'google':
        return this.createGoogle()
      default:
        this.logger.warn(`Unknown LLM_PROVIDER='${provider}', falling back to openai`)
        return this.createOpenAI()
    }
  }

  private createOpenAI(): BaseChatModel {
    const model = process.env.OPENAI_MODEL ?? 'gpt-4.1'
    const apiKey = process.env.OPENAI_API_KEY
    if (!apiKey) {
      throw new Error('OPENAI_API_KEY is required when LLM_PROVIDER=openai')
    }
    this.logger.log(`Using OpenAI model: ${model}`)
    return new ChatOpenAI({
      model,
      apiKey,
      temperature: 0,
      streaming: true,
    })
  }

  private createAnthropic(): BaseChatModel {
    const model = process.env.ANTHROPIC_MODEL ?? 'claude-sonnet-4-6'
    const apiKey = process.env.ANTHROPIC_API_KEY
    if (!apiKey) {
      throw new Error('ANTHROPIC_API_KEY is required when LLM_PROVIDER=anthropic')
    }
    this.logger.log(`Using Anthropic model: ${model}`)
    return new ChatAnthropic({
      model,
      apiKey,
      temperature: 0,
      streaming: true,
    })
  }

  private createGoogle(): BaseChatModel {
    const model = process.env.GOOGLE_MODEL ?? 'gemini-2.0-flash'
    const apiKey = process.env.GOOGLE_API_KEY
    if (!apiKey) {
      throw new Error('GOOGLE_API_KEY is required when LLM_PROVIDER=google')
    }
    this.logger.log(`Using Google model: ${model}`)
    return new ChatGoogleGenerativeAI({
      model,
      apiKey,
      temperature: 0,
      streaming: true,
    })
  }
}
