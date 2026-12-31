import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Local development/preview proxy only; a hosted frontend needs a deployed API.
const proxy = { '/api': { target: 'http://localhost:5000', changeOrigin: true } }
export default defineConfig({
  plugins: [react()],
  server: { proxy },
  preview: { proxy },
})
