<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import embed, { type Result, type VisualizationSpec } from 'vega-embed'
import type { DataChartPart } from '@generative-ui/shared'

const props = defineProps<{
  data: DataChartPart['data']
}>()

const containerRef = ref<HTMLDivElement | null>(null)
const errorMsg = ref<string | null>(null)
const isRendering = ref(false)
let currentResult: Result | null = null

async function render() {
  if (!containerRef.value) return
  errorMsg.value = null
  isRendering.value = true

  // Limpa render anterior antes de criar o novo
  if (currentResult) {
    currentResult.finalize()
    currentResult = null
  }

  try {
    // IMPORTANTE: vega-embed usa `structuredClone()` internamente no spec, e
    // structuredClone NÃO consegue clonar Proxies do Vue (reactive). O `props.data.spec`
    // que vem do useChat annotations é um proxy reativo. JSON-clone resolve em uma
    // tacada — desreativa e devolve um objeto plain. Spec Vega-Lite é só JSON, sem
    // funções nem Symbols, então o round-trip é seguro.
    const plainSpec = JSON.parse(JSON.stringify(props.data.spec)) as VisualizationSpec

    currentResult = await embed(containerRef.value, plainSpec, {
      actions: { export: true, source: false, compiled: false, editor: false },
      renderer: 'canvas',
      // Tema light pra combinar com o canvas
      config: {
        background: 'transparent',
        view: { stroke: 'transparent' },
        font: 'system-ui, -apple-system, sans-serif',
      },
    })
  } catch (err) {
    errorMsg.value = (err as Error).message ?? 'Falha ao renderizar gráfico'
  } finally {
    isRendering.value = false
  }
}

onMounted(render)

// Re-renderiza se a spec mudar (raro — cada part tem id estável, mas defensive)
watch(() => props.data.spec, render, { deep: true })

onBeforeUnmount(() => {
  if (currentResult) {
    currentResult.finalize()
    currentResult = null
  }
})
</script>

<template>
  <div class="vega-chart-part">
    <div v-if="errorMsg" class="error">
      <strong>Erro ao renderizar gráfico:</strong>
      <p>{{ errorMsg }}</p>
    </div>
    <div ref="containerRef" class="container" :class="{ rendering: isRendering }" />
  </div>
</template>

<style scoped>
.vega-chart-part {
  background: var(--bg-card);
  padding: 1rem;
  display: flex;
  justify-content: center;
}

.container {
  width: 100%;
  min-height: 200px;
  display: flex;
  justify-content: center;
}

.container.rendering {
  opacity: 0.4;
}

.container :deep(canvas),
.container :deep(svg) {
  max-width: 100%;
  height: auto;
}

/* Esconde o menu de ações default do vega-embed e estiliza o nosso */
.container :deep(.vega-embed) {
  width: 100%;
}

.container :deep(.vega-embed summary) {
  color: var(--text-muted);
  font-size: 0.7rem;
}

.error {
  background: var(--error-bg);
  color: var(--error);
  border: 1px solid var(--error-border);
  border-radius: 6px;
  padding: 0.75rem 1rem;
  font-size: 0.8rem;
}

.error p {
  margin: 0.35rem 0 0 0;
  font-family: 'Fira Code', Consolas, monospace;
  font-size: 0.75rem;
}
</style>
