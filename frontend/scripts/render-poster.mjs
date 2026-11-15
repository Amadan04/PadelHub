// Renders src/assets/court-poster.{avif,webp} from the live hero scene (view 0) — spec/08 fallbacks.
// Needs the dev server on :5173 (pnpm dev), Google Chrome, and ffmpeg with libwebp + libaom.
//   node scripts/render-poster.mjs
import { chromium } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const base = process.env.POSTER_URL ?? 'http://127.0.0.1:5173'
const out = join(import.meta.dirname, '..', 'src', 'assets')
const png = join(mkdtempSync(join(tmpdir(), 'poster-')), 'poster.png')
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } })
await page.goto(`${base}/dev/court?mode=hero&view=0&bare=1`, { waitUntil: 'networkidle' })
await page.waitForTimeout(5000)
await page.screenshot({ path: png })
await browser.close()
execFileSync('ffmpeg', [
  '-loglevel',
  'error',
  '-y',
  '-i',
  png,
  '-c:v',
  'libwebp',
  '-quality',
  '72',
  join(out, 'court-poster.webp'),
])
execFileSync('ffmpeg', [
  '-loglevel',
  'error',
  '-y',
  '-i',
  png,
  '-c:v',
  'libaom-av1',
  '-still-picture',
  '1',
  '-crf',
  '38',
  join(out, 'court-poster.avif'),
])
console.log('poster written to src/assets/court-poster.{avif,webp}')
