import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const api = process.env.LAB_API ?? 'http://localhost:4317'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5317,
    // same-origin API through the proxy, so a Cloudflare quick tunnel to :5317 serves the whole lab
    allowedHosts: ['.trycloudflare.com'],
    proxy: {
      '/api': { target: api, changeOrigin: true },
      '/files': { target: api, changeOrigin: true },
    },
  },
  preview: { port: 5318, allowedHosts: ['.trycloudflare.com'], proxy: { '/api': { target: api, changeOrigin: true }, '/files': { target: api, changeOrigin: true } } },
})
