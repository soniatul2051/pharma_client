import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const dirname = path.dirname(fileURLToPath(import.meta.url))
const rootEnvDir = path.resolve(dirname, '..')

export default defineConfig({
  envDir: fs.existsSync(path.join(rootEnvDir, '.env')) ? rootEnvDir : dirname,
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(dirname, './src'),
    },
  },
  build: {
    // Deliberately no `manualChunks`. Grouping vendors by hand was measured
    // here and made things worse: 269 kB gzip on first paint against 132 kB
    // with Vite's own splitting. Naming a chunk forces every module in it into
    // one output file, so a single statically-reached module drags the whole
    // group into the entry's static graph — quill and jsbarcode were being
    // preloaded on the login screen despite only ever being reached from lazy
    // routes. Vite splits per module and keeps that boundary intact.
    //
    // Raised from Vite's 500 kB default only because the entry legitimately
    // carries React plus the shell; the route chunks are all well under it.
    chunkSizeWarningLimit: 700,
  },
  server: {
    port: 5180,
  },
})
