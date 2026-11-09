import { execSync } from 'node:child_process'
import path from 'node:path'

/**
 * Fresh demo data for every run (the suite books courts). Locally this reseeds through the compose API
 * container; CI or a remote API sets E2E_RESEED_CMD, or E2E_RESEED=0 to skip.
 * The API must run with RATE_LIMIT_ENABLED=false: every test logs in through the UI.
 */
export default function globalSetup() {
  if (process.env.E2E_RESEED === '0') return
  const cmd = process.env.E2E_RESEED_CMD ?? 'docker compose exec -T api python -m app.cli seed --reset'
  execSync(cmd, { cwd: path.resolve(process.cwd(), '..'), stdio: 'inherit' })
}
