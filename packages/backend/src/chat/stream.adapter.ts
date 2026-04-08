import type { DataStreamWriter, JSONValue } from 'ai'
import type { StreamEvent } from '@langchain/core/tracers/log_stream'
import { UIDataPart } from '@generative-ui/shared'

/**
 * Traduz events do `graph.streamEvents()` (LangGraph) em writes no
 * `DataStreamWriter` do Vercel AI SDK.
 *
 * Tipos de event tratados:
 * - `on_chat_model_stream`: tokens do LLM → text-delta na resposta
 * - `on_custom_event` (`ui-data-part`): dispatchCustomEvent emitido por tools
 *   (ex: `data-sql`, `data-table`, `data-chart`) → writeData
 *
 * Os custom events vêm com payload já validado pelos tipos do `@generative-ui/shared`.
 * O try/catch de validação Zod é uma rede de segurança caso uma tool emita algo malformado.
 */
export async function pipeGraphEventsToDataStream(
  events: AsyncIterable<StreamEvent>,
  writer: DataStreamWriter,
): Promise<void> {
  for await (const ev of events) {
    if (ev.event === 'on_chat_model_stream') {
      // chunk pode ser AIMessageChunk; .content pode ser string ou MessageContentComplex[]
      const chunk = ev.data?.chunk
      const text = extractText(chunk)
      if (text) {
        // O Vercel AI SDK Data Stream Protocol espera um text part. O writer
        // expõe writeData pra dados customizados; pra texto puro a forma
        // canônica é write() com o formato `0:"<json-encoded text>"\n`.
        writer.write(`0:${JSON.stringify(text)}\n`)
      }
      continue
    }

    if (ev.event === 'on_custom_event' && ev.name === 'ui-data-part') {
      const parsed = UIDataPart.safeParse(ev.data)
      if (!parsed.success) {
        // eslint-disable-next-line no-console
        console.warn('[stream.adapter] invalid ui-data-part event', parsed.error.flatten())
        continue
      }
      // writeMessageAnnotation (`8:`) é o canal genérico do AI SDK pra payloads
      // estruturados anexados à mensagem assistente. O frontend lê via
      // `message.annotations` no useChat.
      // Cast: `parsed.data` é UIDataPart (validado pelo Zod, garantidamente JSON-safe).
      writer.writeMessageAnnotation(parsed.data as unknown as JSONValue)
      continue
    }
  }
}

function extractText(chunk: unknown): string {
  if (!chunk) return ''
  if (typeof chunk === 'string') return chunk
  if (typeof chunk === 'object' && chunk !== null && 'content' in chunk) {
    const content = (chunk as { content: unknown }).content
    if (typeof content === 'string') return content
    if (Array.isArray(content)) {
      return content
        .map((c) => {
          if (typeof c === 'string') return c
          if (typeof c === 'object' && c !== null && 'text' in c) {
            const t = (c as { text: unknown }).text
            return typeof t === 'string' ? t : ''
          }
          return ''
        })
        .join('')
    }
  }
  return ''
}
