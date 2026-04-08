<script setup lang="ts">
import { computed } from 'vue'
import PartRenderer from '@/components/PartRenderer.vue'
import type { CanvasItem } from '@/composables/useGenerativeChat'

const props = defineProps<{
  item: CanvasItem
}>()

const typeLabel = computed(() => {
  const map: Record<string, string> = {
    'data-sql': 'SQL',
    'data-table': 'tabela',
    'data-chart': 'gráfico',
  }
  return map[props.item.part.type] ?? props.item.part.type
})
</script>

<template>
  <article class="part-card">
    <header>
      <span class="origin">resposta #{{ item.messageIndex }}</span>
      <span class="type">{{ typeLabel }}</span>
    </header>
    <div class="body">
      <PartRenderer :part="item.part" />
    </div>
  </article>
</template>

<style scoped>
.part-card {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.03);
}

header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.5rem 0.85rem;
  border-bottom: 1px solid var(--border);
  background: var(--bg-canvas);
}

.origin {
  font-size: 0.7rem;
  color: var(--text-muted);
  font-weight: 500;
}

.type {
  font-size: 0.65rem;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--accent-text);
  background: var(--accent-soft);
  padding: 0.1rem 0.5rem;
  border-radius: 3px;
  font-weight: 600;
}

.body {
  padding: 0;
}
</style>
