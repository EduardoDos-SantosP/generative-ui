import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  // O `@generative-ui/shared` é um workspace package CJS (linkado via pnpm).
  // Por padrão, Vite NÃO pré-bundla deps de workspace — só pré-bundla de
  // node_modules. Sem pré-bundle, Vite tenta carregar o `dist/index.js` CJS
  // como ESM e quebra com "does not provide an export named 'X'".
  // optimizeDeps.include força esbuild a converter o pacote pra ESM.
  optimizeDeps: {
    include: ['@generative-ui/shared'],
  },
  server: {
    port: 5173,
    proxy: {
      // Reaproveita a mesma origem que o useChat default usa, sem precisar setar `api`.
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
})
