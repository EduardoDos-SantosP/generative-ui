import { defineAsyncComponent, shallowRef } from 'vue'
import type { Component } from 'vue'
import SqlBlockPart from '@/components/parts/SqlBlockPart.vue'
import DataTablePart from '@/components/parts/DataTablePart.vue'
import type { UIDataPartType } from '@generative-ui/shared'

/**
 * Registry síncrono de tipos de `data-*` part → componente Vue.
 *
 * `shallowRef` (não `ref`) evita Vue tentar fazer reactive deep nos componentes.
 * `data-chart` é lazy via `defineAsyncComponent` porque vega-embed pesa ~600KB
 * e nem toda conversa precisa de gráfico.
 */
export const partRegistry = shallowRef<Record<UIDataPartType, Component>>({
  'data-sql': SqlBlockPart,
  'data-table': DataTablePart,
  'data-chart': defineAsyncComponent(() => import('@/components/parts/VegaChartPart.vue')),
})
