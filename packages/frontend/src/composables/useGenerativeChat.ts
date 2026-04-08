import { useChat } from '@ai-sdk/vue'
import type { Message } from '@ai-sdk/vue'
import { computed, reactive } from 'vue'
import { UIDataPart, type UIDataPart as UIDataPartType } from '@generative-ui/shared'

/**
 * Item do canvas: um data part anotado com a origem (qual turno do assistente
 * gerou ele). Usado pra mostrar "from #N" no header do PartCard.
 */
export interface CanvasItem {
  /** Índice do turno do assistente (1-based). */
  messageIndex: number
  /** ID da mensagem que originou esse part (pra dedupe/keys). */
  messageId: string
  part: UIDataPartType
}

/**
 * Wrapper sobre `useChat` do `@ai-sdk/vue` que extrai os custom data parts
 * (anotações de mensagem com `type: 'data-*'`) e os disponibiliza tipados.
 *
 * O backend manda essas partes via `writer.writeMessageAnnotation()` (no
 * `stream.adapter.ts`), validadas com Zod do `@generative-ui/shared`.
 * Aqui re-validamos no front pra defesa em profundidade.
 */
export function useGenerativeChat() {
  /**
   * Map reativo de `message.id` (assistant) → duração em ms.
   * Populado em `onFinish` quando o stream da resposta termina.
   * `reactive(new Map())` é tracked nativamente pelo Vue 3.
   */
  const messageDurations = reactive(new Map<string, number>())

  /** Timestamp do último submit do usuário, usado pra calcular a duração no onFinish. */
  let pendingStartTime: number | null = null

  const chat = useChat({
    api: '/api/chat',
    streamProtocol: 'data',
    onFinish: (message) => {
      if (pendingStartTime !== null) {
        messageDurations.set(message.id, Date.now() - pendingStartTime)
        pendingStartTime = null
      }
    },
    onError: () => {
      // Se houve erro, descarta o timing pendente
      pendingStartTime = null
    },
  })

  /**
   * Wrapper sobre `handleSubmit` que registra o timestamp do submit
   * antes de delegar pro original. Usado pelo `ChatPanel.vue`.
   */
  function handleSubmitWithTiming(event?: Event) {
    pendingStartTime = Date.now()
    chat.handleSubmit(event)
  }

  /** Para uma mensagem específica, retorna a lista de UIDataPart anexada. */
  function getDataParts(message: Message): UIDataPartType[] {
    const annotations = message.annotations
    if (!annotations || !Array.isArray(annotations)) return []

    const parts: UIDataPartType[] = []
    for (const ann of annotations) {
      const parsed = UIDataPart.safeParse(ann)
      if (parsed.success) {
        parts.push(parsed.data)
      }
    }
    return parts
  }

  /**
   * Lista flat de TODOS os data parts de TODAS as mensagens do assistente,
   * em ordem cronológica. É o que o `Canvas.vue` consome pra renderizar o feed.
   */
  const allDataParts = computed<CanvasItem[]>(() => {
    const items: CanvasItem[] = []
    let assistantTurnIdx = 0
    for (const msg of chat.messages.value) {
      if (msg.role !== 'assistant') continue
      assistantTurnIdx++
      for (const part of getDataParts(msg)) {
        items.push({
          messageIndex: assistantTurnIdx,
          messageId: msg.id,
          part,
        })
      }
    }
    return items
  })

  /** Lookup helper: pega a duração de uma mensagem (undefined se ainda em curso ou sem dados). */
  function getDuration(messageId: string): number | undefined {
    return messageDurations.get(messageId)
  }

  return {
    ...chat,
    handleSubmit: handleSubmitWithTiming,
    isWorking: computed(() => chat.status.value === 'streaming' || chat.status.value === 'submitted'),
    getDataParts,
    allDataParts,
    getDuration,
  }
}
