<script setup lang="ts">
import { ref } from 'vue'
import type { DataSqlPart } from '@generative-ui/shared'

defineProps<{
  data: DataSqlPart['data']
}>()

const collapsed = ref(false)
const copied = ref(false)

async function copy(query: string) {
  try {
    await navigator.clipboard.writeText(query)
    copied.value = true
    setTimeout(() => (copied.value = false), 1500)
  } catch {
    // ignora — clipboard pode não estar disponível
  }
}
</script>

<template>
  <div class="sql-block">
    <header>
      <span class="label">SQL gerado</span>
      <div class="actions">
        <button type="button" class="btn" @click="copy(data.query)">
          {{ copied ? 'copiado' : 'copiar' }}
        </button>
        <button type="button" class="btn" @click="collapsed = !collapsed">
          {{ collapsed ? 'expandir' : 'recolher' }}
        </button>
      </div>
    </header>
    <pre v-if="!collapsed"><code>{{ data.query }}</code></pre>
  </div>
</template>

<style scoped>
.sql-block {
  background: var(--bg-card);
  overflow: hidden;
}

header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.45rem 0.85rem;
  background: var(--bg-elev);
  border-bottom: 1px solid var(--border);
}

.label {
  font-size: 0.7rem;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--text-muted);
  font-weight: 600;
}

.actions {
  display: flex;
  gap: 0.4rem;
}

.btn {
  background: var(--bg-card);
  border: 1px solid var(--border);
  color: var(--text-muted);
  font-size: 0.7rem;
  padding: 0.15rem 0.55rem;
  border-radius: 3px;
  transition: background-color 0.15s;
}

.btn:hover {
  background: var(--bg-hover);
  color: var(--text);
}

pre {
  margin: 0;
  padding: 0.85rem;
  overflow-x: auto;
  font-family: 'Fira Code', 'Cascadia Code', Consolas, monospace;
  font-size: 0.82rem;
  line-height: 1.5;
  color: var(--text);
  background: var(--bg-card);
}
</style>
