import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath, URL } from 'node:url'
import { brotliCompressSync, constants as zlib, gzipSync } from 'node:zlib'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// 127.0.0.1, not localhost: Node may resolve localhost to ::1 first, where Docker isn't listening
const apiTarget = process.env.VITE_API_PROXY ?? 'http://127.0.0.1:8000'

// `vite preview` (E2E, Lighthouse, ZAP) sends the same security headers as production, where the API serves the
// built app (backend/app/core/headers.py, kept equal by backend/tests/test_spa.py). HSTS is production-only.
const previewHeaders = JSON.parse(
  readFileSync(new URL('./security-headers.json', import.meta.url), 'utf8'),
) as Record<string, string>

// Text files are compressed once at build time (.br and .gz next to each file); the API serves the smallest one
// the browser accepts (backend/app/core/spa.py). Images and fonts are already compressed.
const COMPRESSIBLE = /\.(js|css|html|svg|json|txt)$/

function precompress(dir: string) {
  for (const name of readdirSync(dir)) {
    const file = join(dir, name)
    if (statSync(file).isDirectory()) precompress(file)
    else if (COMPRESSIBLE.test(name) && statSync(file).size >= 1024) {
      const raw = readFileSync(file)
      writeFileSync(`${file}.br`, brotliCompressSync(raw, { params: { [zlib.BROTLI_PARAM_QUALITY]: 11 } }))
      writeFileSync(`${file}.gz`, gzipSync(raw, { level: 9 }))
    }
  }
}

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'precompress',
      apply: 'build',
      closeBundle() {
        precompress(fileURLToPath(new URL('./dist', import.meta.url)))
      },
    },
    {
      name: 'preview-security-headers',
      configurePreviewServer(server) {
        server.middlewares.use((_req, res, next) => {
          for (const [k, v] of Object.entries(previewHeaders)) res.setHeader(k, v)
          next()
        })
      },
    },
  ],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: {
    port: 5173,
    proxy: { '/api': { target: apiTarget } },
  },
  preview: { port: 4173, proxy: { '/api': { target: apiTarget } } },
  build: {
    target: 'es2022',
    sourcemap: true,
  },
})
