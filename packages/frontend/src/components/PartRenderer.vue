<script setup lang="ts">
import { computed } from 'vue'
import type { UIDataPart } from '@generative-ui/shared'
import { partRegistry } from '@/registry/part-registry'

const props = defineProps<{
  part: UIDataPart
}>()

const component = computed(() => partRegistry.value[props.part.type])
</script>

<template>
  <component v-if="component" :is="component" :data="part.data" />
  <div v-else class="unknown-part">
    Tipo de part desconhecido: <code>{{ part.type }}</code>
  </div>
</template>

<style scoped>
.unknown-part {
  padding: 0.5rem;
  background: rgba(248, 113, 113, 0.1);
  border: 1px dashed rgba(248, 113, 113, 0.4);
  border-radius: 4px;
  font-size: 0.85rem;
  color: #f87171;
}
</style>
