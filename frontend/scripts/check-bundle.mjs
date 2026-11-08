// Fails CI when the initial JS (everything except the lazy 3D chunk) exceeds the budget (spec/06-frontend.md).
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'

const BUDGET_KB = 170
const THREE_BUDGET_KB = 300
const dir = join(import.meta.dirname, '..', 'dist', 'assets')
let initial = 0
let three = 0
for (const f of readdirSync(dir).filter((n) => n.endsWith('.js'))) {
  const kb = gzipSync(readFileSync(join(dir, f))).length / 1024
  if (/three|court|CourtCanvas/i.test(f)) three += kb
  else initial += kb
}
console.log(`initial JS ${initial.toFixed(1)} KB gz (budget ${BUDGET_KB}), 3D ${three.toFixed(1)} KB gz (budget ${THREE_BUDGET_KB})`)
if (initial > BUDGET_KB || three > THREE_BUDGET_KB) process.exit(1)
