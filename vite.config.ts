import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  server: {
    proxy: {
      // En dev, `vercel dev` sert le backend sur http://127.0.0.1:3000/api
      '/v1': {
        target: process.env.VITE_API_PROXY_TARGET || 'http://127.0.0.1:3000/api',
        changeOrigin: true,
      },
      '/health': {
        target: process.env.VITE_API_PROXY_TARGET || 'http://127.0.0.1:3000/api',
        changeOrigin: true,
      },
    },
  },
})
