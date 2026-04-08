import { Body, Controller, Post, Res } from '@nestjs/common'
import type { Response } from 'express'
import { pipeDataStreamToResponse, type Message } from 'ai'
import { randomUUID } from 'node:crypto'
import { ChatService } from './chat.service'
import { pipeGraphEventsToDataStream } from './stream.adapter'

interface ChatRequestBody {
  messages: Message[]
  threadId?: string
}

@Controller('api/chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  /**
   * POST /api/chat — endpoint que o `useChat` do `@ai-sdk/vue` consome.
   *
   * Usa `pipeDataStreamToResponse` (built-in do `ai`) que aceita `ServerResponse`
   * Node nativamente — perfeito pro adapter Express (memory: backend_stack).
   *
   * Headers SSE são setados automaticamente por `pipeDataStreamToResponse`.
   * `@Res()` desliga interceptors do Nest, o que é aceitável aqui (PoC).
   */
  @Post()
  chat(@Body() body: ChatRequestBody, @Res() res: Response): void {
    const threadId = body.threadId ?? randomUUID()

    pipeDataStreamToResponse(res, {
      execute: async (writer) => {
        const events = this.chatService.streamGraph(body.messages, threadId)
        await pipeGraphEventsToDataStream(events, writer)
      },
      onError: (err) => {
        // eslint-disable-next-line no-console
        console.error('[chat] stream error', err)
        return (err as Error).message ?? 'Internal stream error'
      },
    })
  }
}
