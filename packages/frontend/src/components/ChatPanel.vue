<script setup lang="ts">
import MessageList from '@/components/MessageList.vue'
import type { useGenerativeChat } from '@/composables/useGenerativeChat'

defineProps<{
  chat: ReturnType<typeof useGenerativeChat>
}>()
</script>

<template>
  <aside class="chat-panel">
    <header class="chat-header">
      <h2>Chat</h2>
      <p class="muted">Pergunte sobre os dados em linguagem natural</p>
    </header>

    <MessageList
      :messages="chat.messages.value"
      :is-working="chat.isWorking.value"
      :get-duration="chat.getDuration"
    />

    <div v-if="chat.error.value" class="error-bar">
      Erro: {{ chat.error.value.message ?? 'falha desconhecida' }}
    </div>

    <form class="composer" @submit="chat.handleSubmit">
      <input
        v-model="chat.input.value"
        type="text"
        placeholder="Pergunte algo…"
        :disabled="chat.isWorking.value"
        autofocus
      />
      <button
        v-if="!chat.isWorking.value"
        type="submit"
        :disabled="!chat.input.value.trim()"
      >
        Enviar
      </button>
      <button v-else type="button" class="stop" @click="chat.stop">
        Parar
      </button>
    </form>
  </aside>
</template>

<style scoped>
.chat-panel {
  display: flex;
  flex-direction: column;
  background: var(--bg-chat);
  border-left: 1px solid var(--border);
  height: 100vh;
  overflow: hidden;
}

.chat-header {
  padding: 1rem 1.25rem 0.75rem;
  border-bottom: 1px solid var(--border);
}

.chat-header h2 {
  margin: 0;
  font-size: 0.95rem;
  font-weight: 600;
}

.muted {
  margin: 0.15rem 0 0;
  font-size: 0.75rem;
  color: var(--text-muted);
}

.error-bar {
  background: var(--error-bg);
  color: var(--error);
  border-top: 1px solid var(--error-border);
  padding: 0.6rem 1.25rem;
  font-size: 0.78rem;
}

.composer {
  display: flex;
  gap: 0.5rem;
  padding: 0.75rem 1rem 1rem;
  border-top: 1px solid var(--border);
  background: var(--bg-chat);
}

.composer input {
  flex: 1;
  padding: 0.55rem 0.75rem;
  background: var(--bg-canvas);
  border: 1px solid var(--border);
  border-radius: 6px;
  font-size: 0.85rem;
  outline: none;
  transition: border-color 0.15s;
}

.composer input:focus {
  border-color: var(--accent);
}

.composer input:disabled {
  background: var(--bg-elev);
  opacity: 0.6;
}

.composer button {
  padding: 0.55rem 1rem;
  background: var(--accent);
  border: none;
  color: var(--text-on-accent);
  border-radius: 6px;
  font-weight: 600;
  font-size: 0.8rem;
  transition: background-color 0.15s;
}

.composer button:hover:not(:disabled) {
  background: var(--accent-hover);
}

.composer button:disabled {
  opacity: 0.4;
}

.composer .stop {
  background: var(--error);
}

.composer .stop:hover {
  background: #b91c1c;
}
</style>
