import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: '/ghost-in-the-plant-room/',
  test: {
    globals: true,
    environment: 'jsdom',
  }
})
