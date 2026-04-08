<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import PartCard from '@/components/PartCard.vue'
import type { CanvasItem } from '@/composables/useGenerativeChat'

const props = defineProps<{
  items: CanvasItem[]
  isWorking: boolean
}>()

const scrollEl = ref<HTMLDivElement | null>(null)

// Auto-scroll pra mostrar o artefato mais recente quando algo novo chega.
watch(
  () => props.items.length,
  async () => {
    await nextTick()
    if (scrollEl.value) {
      scrollEl.value.scrollTo({
        top: scrollEl.value.scrollHeight,
        behavior: 'smooth',
      })
    }
  },
)
</script>

<template>
  <section class="canvas">
    <header class="canvas-header">
      <h1>Workspace</h1>
      <span v-if="isWorking" class="status">
        <span class="dot" />
        processando
      </span>
      <span v-else-if="items.length > 0" class="count">
        {{ items.length }} {{ items.length === 1 ? 'artefato' : 'artefatos' }}
      </span>
    </header>

    <div ref="scrollEl" class="canvas-scroll">
      <div v-if="items.length === 0" class="empty">
        <div class="empty-icon">⌘</div>
        <p class="empty-title">Nenhum artefato ainda</p>
        <p class="empty-hint">
          Faça uma pergunta no chat à direita pra ver os resultados aqui.
        </p>
      </div>

      <PartCard
        v-for="item in items"
        :key="`${item.messageId}-${item.part.id}`"
        :item="item"
      />
    </div>
  </section>
</template>

<style scoped>
.canvas {
  display: flex;
  flex-direction: column;
  background: var(--bg-canvas);
  overflow: hidden;
}

.canvas-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1rem 1.5rem;
  border-bottom: 1px solid var(--border);
  background: var(--bg-canvas);
}

.canvas-header h1 {
  margin: 0;
  font-size: 0.95rem;
  font-weight: 600;
  letter-spacing: 0.01em;
}

.status,
.count {
  font-size: 0.75rem;
  color: var(--text-muted);
  display: flex;
  align-items: center;
  gap: 0.4rem;
}

.dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--accent);
  animation: pulse 1.4s infinite;
}

@keyframes pulse {
  0%, 100% { opacity: 0.3; }
  50%      { opacity: 1; }
}

.canvas-scroll {
  flex: 1;
  /* IMPORTANTE: por padrão flex items têm min-height: auto, o que faz o
     container crescer pra caber o conteúdo intrínseco em vez de respeitar
     `flex: 1` e ativar o scroll. min-height: 0 destrava esse comportamento. */
  min-height: 0;
  overflow-y: auto;
  padding: 1.25rem 1.5rem 2rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

/* Defesa extra: cards não devem ser comprimidos pra caber. Eles mantêm o
   tamanho intrínseco e o canvas-scroll faz scroll quando passa do limite. */
.canvas-scroll > * {
  flex-shrink: 0;
}

.empty {
  margin: auto;
  text-align: center;
  max-width: 320px;
  color: var(--text-muted);
}

.empty-icon {
  font-size: 2.5rem;
  opacity: 0.25;
  margin-bottom: 0.75rem;
}

.empty-title {
  margin: 0 0 0.35rem 0;
  font-size: 0.95rem;
  font-weight: 500;
  color: var(--text);
}

.empty-hint {
  margin: 0;
  font-size: 0.8rem;
}
</style>
