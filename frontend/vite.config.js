import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  // Strip console.* calls (and debugger statements) from production builds only.
  // Development (npm run dev) keeps all logs.
  esbuild: mode === 'production' ? { drop: ['console', 'debugger'] } : {},
}))