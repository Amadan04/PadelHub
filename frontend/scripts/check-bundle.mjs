// Bundle budgets (spec/06-frontend.md): initial JS ≤ 170 KB gz, the lazy 3D chunks ≤ 300 KB gz.
// "Initial" is what index.html loads before any lazy import: the entry script and its modulepreloads.
// Lazy route chunks are reported but not counted.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'

const BUDGET_KB = 170
const THREE_BUDGET_KB = 300
const dist = join(import.meta.dirname, '..', 'dist')
const gz = (rel) => gzipSync(readFileSync(join(dist, rel))).length / 1024

const html = readFileSync(join(dist, 'index.html'), 'utf8')
const entry = [...html.matchAll(/<script[^>]+type="module"[^>]+src="\/([^"]+\.js)"/g)].map((m) => m[1])
const preloads = [...html.matchAll(/<link[^>]+rel="modulepreload"[^>]+href="\/([^"]+\.js)"/g)].map(
  (m) => m[1],
)
const initialFiles = new Set([...entry, ...preloads])
if (entry.length === 0) {
  console.error('No module entry script found in dist/index.html')
  process.exit(1)
}

let initial = 0
let three = 0
let lazy = 0
for (const f of readdirSync(join(dist, 'assets')).filter((n) => n.endsWith('.js'))) {
  const rel = `assets/${f}`
  const kb = gz(rel)
  if (initialFiles.has(rel)) initial += kb
  else if (/three|court|CourtStage|CourtScene/i.test(f)) three += kb
  else lazy += kb
}
console.log(
  `initial JS ${initial.toFixed(1)} KB gz (budget ${BUDGET_KB}), 3D ${three.toFixed(1)} KB gz (budget ${THREE_BUDGET_KB}), lazy routes ${lazy.toFixed(1)} KB gz`,
)
if (initial > BUDGET_KB || three > THREE_BUDGET_KB) process.exit(1)
