import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  server: {
    proxy: { '/buttie-rp/api': { target: 'http://127.0.0.1:8806', ws: true } },
  },
  build: { chunkSizeWarningLimit: 850 },
})
