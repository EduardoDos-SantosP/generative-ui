<script setup lang="ts">
import { useGenerativeChat } from '@/composables/useGenerativeChat'
import Canvas from '@/components/Canvas.vue'
import ChatPanel from '@/components/ChatPanel.vue'

const chat = useGenerativeChat()
</script>

<template>
  <div class="workspace">
    <Canvas :items="chat.allDataParts.value" :is-working="chat.isWorking.value" />
    <ChatPanel :chat="chat" />
  </div>
</template>

<style scoped>
.workspace {
  display: grid;
  grid-template-columns: 1fr 380px;
  height: 100vh;
  background: var(--bg-canvas);
}
</style>
