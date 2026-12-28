// One self-contained HTML file (for sharing a preview): `npm run build:single` → dist-single/index.html
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

export default defineConfig({
  plugins: [react(), viteSingleFile()],
  define: { 'import.meta.env.VITE_SINGLE': '"1"' },
  worker: { format: 'es', rollupOptions: { output: { inlineDynamicImports: true } } },
  build: { outDir: 'dist-single', assetsInlineLimit: 100_000_000 },
})
