import { Injectable } from '@nestjs/common'
import { HumanMessage, AIMessage, type BaseMessage } from '@langchain/core/messages'
import type { Message } from 'ai'
import { GraphFactory } from '../agent/graph.factory'

/**
 * Bridge entre as mensagens do chat (formato Vercel AI SDK) e o input
 * do graph LangGraph (BaseMessage[] do langchain core).
 *
 * Expõe um AsyncIterable de events do `streamEvents` pro controller consumir
 * via `pipeDataStreamToResponse` + tradução em `stream.adapter.ts`.
 */
@Injectable()
export class ChatService {
  constructor(private readonly graphFactory: GraphFactory) { }

  /**
   * Roda o graph e retorna o iterable de stream events.
   * Não processa os events aqui — o controller faz isso via stream adapter.
   */
  streamGraph(messages: Message[], threadId: string) {
    const graph = this.graphFactory.getGraph()
    const langchainMessages = messages.map(toLangChainMessage)

    return graph.streamEvents(
      { messages: langchainMessages },
      {
        version: 'v2',
        configurable: { thread_id: threadId },
        recursionLimit: 20,
      },
    )
  }
}

function toLangChainMessage(m: Message): BaseMessage {
  if (m.role === 'user') {
    return new HumanMessage(m.content)
  }
  if (m.role === 'assistant') {
    return new AIMessage(m.content)
  }
  // 'system' / 'data' / 'tool' não devem aparecer no input do useChat — fallback como Human
  return new HumanMessage(m.content)
}
