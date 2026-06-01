import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Base path is '/' for local/preview and a subpath (e.g. '/reelgcc/') on GitHub
// Pages. Set via VITE_BASE at build time.
const base = process.env.VITE_BASE || '/'

// https://vite.dev/config/
export default defineConfig({
  base,
  plugins: [react()],
})
