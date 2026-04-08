<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import type { Message } from '@ai-sdk/vue'
import TextPart from '@/components/parts/TextPart.vue'

const props = defineProps<{
  messages: Message[]
  isWorking: boolean
  getDuration: (messageId: string) => number | undefined
}>()

function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`
  if (ms < 10_000) return `${(ms / 1000).toFixed(1)}s`
  return `${Math.round(ms / 1000)}s`
}

const scrollEl = ref<HTMLDivElement | null>(null)

// Auto-scroll quando novas mensagens chegam ou conteúdo cresce.
watch(
  () => [props.messages.length, props.messages.at(-1)?.content],
  async () => {
    await nextTick()
    if (scrollEl.value) {
      scrollEl.value.scrollTop = scrollEl.value.scrollHeight
    }
  },
)

const isEmpty = computed(() => props.messages.length === 0)
</script>

<template>
  <div ref="scrollEl" class="message-list">
    <div v-if="isEmpty" class="empty">
      <p>Comece com uma pergunta sobre os dados.</p>
      <ul class="examples">
        <li><em>"quantos filmes por categoria?"</em></li>
        <li><em>"top 5 atores com mais filmes"</em></li>
        <li><em>"liste as tabelas disponíveis"</em></li>
      </ul>
    </div>

    <article
      v-for="msg in messages"
      :key="msg.id"
      class="message"
      :class="`message-${msg.role}`"
    >
      <header class="message-role">
        <span>{{ msg.role === 'user' ? 'você' : 'assistente' }}</span>
        <span
          v-if="msg.role === 'assistant' && getDuration(msg.id) != null"
          class="duration"
          :title="`${getDuration(msg.id)} ms`"
        >
          · {{ formatDuration(getDuration(msg.id)!) }}
        </span>
      </header>
      <div class="message-body">
        <TextPart v-if="msg.content" :text="msg.content" />
      </div>
    </article>

    <div v-if="isWorking" class="thinking">
      <span class="dot" />
      <span class="dot" />
      <span class="dot" />
    </div>
  </div>
</template>

<style scoped>
.message-list {
  flex: 1;
  /* min-height: 0 destrava o flex pra ativar o overflow scroll
     (flex items têm min-height: auto por padrão) */
  min-height: 0;
  overflow-y: auto;
  padding: 1rem 1rem 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.message-list > * {
  flex-shrink: 0;
}

.empty {
  margin: auto 0;
  padding: 0.5rem;
  color: var(--text-muted);
  font-size: 0.85rem;
}

.empty p {
  margin: 0 0 0.5rem;
}

.examples {
  margin: 0;
  padding-left: 1rem;
  font-size: 0.78rem;
  color: var(--text-faint);
  list-style: none;
}

.examples li {
  margin: 0.25rem 0;
  padding-left: 0;
}

.examples li::before {
  content: '› ';
  color: var(--accent);
  font-weight: 600;
}

.message {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}

.message-role {
  font-size: 0.65rem;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--text-faint);
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 0.3rem;
}

.duration {
  color: var(--text-faint);
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  text-transform: none;
  letter-spacing: 0;
}

.message-user .message-role {
  color: var(--accent-text);
}

.message-body {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 0.6rem 0.85rem;
  font-size: 0.85rem;
}

.message-user .message-body {
  background: var(--accent-soft);
  border-color: var(--border);
}

.thinking {
  display: flex;
  gap: 0.3rem;
  padding: 0.5rem 0.85rem;
}

.dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--text-faint);
  animation: pulse 1.4s infinite ease-in-out;
}

.dot:nth-child(2) {
  animation-delay: 0.2s;
}

.dot:nth-child(3) {
  animation-delay: 0.4s;
}

@keyframes pulse {
  0%, 80%, 100% { opacity: 0.3; transform: scale(0.8); }
  40% { opacity: 1; transform: scale(1); }
}
</style>
