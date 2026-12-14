import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/productos': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
      '/pedidos': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
})
