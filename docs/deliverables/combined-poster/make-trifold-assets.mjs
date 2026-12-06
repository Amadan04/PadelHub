// Makes the one raster the trifold poster needs that is not already in _shared/: the score gauges of the
// real Lighthouse report (live home page, phone, re-run after 1.1), rendered at 4x so it prints sharp.
// Usage (from the repo root): node docs/deliverables/combined-poster/make-trifold-assets.mjs
import { createRequire } from 'node:module'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const here = import.meta.dirname
const require = createRequire(resolve(here, '../../../frontend/package.json'))
const { chromium } = require('@playwright/test')

const report = resolve(here, '../_shared/evidence/after-1.1-2026-11-16/lighthouse/deployed-home-mobile.report.html')
const out = resolve(here, 'assets/trifold/lighthouse-home-mobile.png')
mkdirSync(resolve(here, 'assets/trifold'), { recursive: true })

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 900, height: 900 }, deviceScaleFactor: 4 })
await page.goto(pathToFileURL(report).href, { waitUntil: 'networkidle' })
await page.waitForSelector('.lh-scores-header .lh-gauge__percentage')
await page.waitForTimeout(1500) // let the gauge animation finish
// clip to the four gauges, with a small margin
const box = await page.evaluate(() => {
  const g = [...document.querySelectorAll('.lh-scores-header .lh-gauge__wrapper, .lh-scores-header .lh-fraction__wrapper')]
    .map((e) => e.getBoundingClientRect())
  const x0 = Math.min(...g.map((r) => r.left)), x1 = Math.max(...g.map((r) => r.right))
  const y0 = Math.min(...g.map((r) => r.top)), y1 = Math.max(...g.map((r) => r.bottom))
  return { x: x0 - 8, y: y0 - 6, width: x1 - x0 + 16, height: y1 - y0 + 12 }
})
await page.screenshot({ path: out, clip: box })
await browser.close()
console.log('wrote', out, JSON.stringify(box))
