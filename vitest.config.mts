import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  resolve: {
    // tsconfig.json の paths（@/*）をそのまま解決する
    tsconfigPaths: true,
  },
  test: {
    environment: 'jsdom',
  },
})
