<script setup lang="ts">
import { computed } from 'vue'
import MarkdownIt from 'markdown-it'

const props = defineProps<{
  text: string
}>()

const md = new MarkdownIt({
  html: false,
  linkify: true,
  breaks: true,
})

const html = computed(() => md.render(props.text))
</script>

<template>
  <div class="text-part" v-html="html" />
</template>

<style scoped>
.text-part {
  line-height: 1.55;
  word-wrap: break-word;
  color: var(--text);
}

.text-part :deep(p) {
  margin: 0 0 0.5em 0;
}

.text-part :deep(p:last-child) {
  margin-bottom: 0;
}

.text-part :deep(code) {
  background: var(--bg-elev);
  color: var(--text);
  padding: 0.1em 0.35em;
  border-radius: 3px;
  font-size: 0.9em;
  border: 1px solid var(--border);
}

.text-part :deep(pre) {
  background: var(--bg-elev);
  color: var(--text);
  padding: 0.75rem;
  border-radius: 6px;
  overflow-x: auto;
  border: 1px solid var(--border);
}

.text-part :deep(pre code) {
  background: transparent;
  border: none;
  padding: 0;
}

.text-part :deep(ul),
.text-part :deep(ol) {
  margin: 0.25em 0 0.5em 0;
  padding-left: 1.25em;
}

.text-part :deep(a) {
  color: var(--accent);
  text-decoration: none;
}

.text-part :deep(a:hover) {
  text-decoration: underline;
}

.text-part :deep(strong) {
  font-weight: 600;
}
</style>
