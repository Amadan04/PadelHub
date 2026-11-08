import { readFileSync } from 'node:fs'
import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// 127.0.0.1, not localhost: Node may resolve localhost to ::1 first, where Docker isn't listening
const apiTarget = process.env.VITE_API_PROXY ?? 'http://127.0.0.1:8000'

// `vite preview` (E2E, Lighthouse, ZAP) sends the same security headers as Vercel, so local runs exercise the
// production CSP. HSTS is left out: preview is plain http.
const vercel = JSON.parse(readFileSync(new URL('./vercel.json', import.meta.url), 'utf8')) as {
  headers: Array<{ source: string; headers: Array<{ key: string; value: string }> }>
}
const previewHeaders = Object.fromEntries(
  vercel.headers[0]!.headers.filter((h) => h.key !== 'Strict-Transport-Security').map((h) => [
    h.key,
    h.value,
  ]),
)

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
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
