// Fit check for the A1 poster. Fails (exit 1) if the panels come within 5 mm of the footer band
// (which fills the bottom margin), if the footer leaves less than 4 mm at the page edge,
// if any panel overflows, or if the built PDF is not exactly one page.
// Usage (from the repo root), after building the PDF:
//   node docs/deliverables/485-poster/check-poster.mjs
import { createRequire } from 'node:module'
import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const here = import.meta.dirname
const require = createRequire(resolve(here, '../../../frontend/package.json'))
const { chromium } = require('@playwright/test')

const PAGE_H = 841, MIN_GAP = 5, MIN_EDGE = 4
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: Math.round(594 / 25.4 * 96), height: Math.round(PAGE_H / 25.4 * 96) } })
await page.emulateMedia({ media: 'print' })
await page.goto(pathToFileURL(resolve(here, 'poster.html')).href, { waitUntil: 'networkidle' })
await page.evaluate(() => document.fonts.ready)
const r = await page.evaluate(() => {
  const mm = (px) => px * 25.4 / 96
  const bottom = Math.max(...[...document.querySelectorAll('main > *')].map((e) => e.getBoundingClientRect().bottom))
  const overflow = [...document.querySelectorAll('.panel, .box, .member, .c, .crop, footer')]
    .filter((e) => e.scrollHeight > e.clientHeight + 4 || e.scrollWidth > e.clientWidth + 4) // 4 px (~1 mm) tolerance for line-box rounding
    .map((e) => e.className)
  const f = document.querySelector('footer')?.getBoundingClientRect()
  return { bottom: mm(bottom), footTop: f ? mm(f.top) : mm(document.body.getBoundingClientRect().bottom) - 15, footBottom: f ? mm(f.bottom) : 0, docH: mm(document.documentElement.scrollHeight), overflow }
})
await browser.close()

const errors = []
const spare = r.footTop - r.bottom
if (spare < MIN_GAP) errors.push(`only ${spare.toFixed(1)} mm between the panels and the footer (need ${MIN_GAP})`)
if (PAGE_H - r.footBottom < MIN_EDGE) errors.push(`footer is ${(PAGE_H - r.footBottom).toFixed(1)} mm from the page edge (need ${MIN_EDGE})`)
if (r.docH > PAGE_H + 0.5) errors.push(`document is ${r.docH.toFixed(1)} mm tall (page is ${PAGE_H})`)
if (r.overflow.length) errors.push(`overflowing elements: ${r.overflow.join(', ')}`)

const pdf = resolve(here, 'COSC485-Poster-PadelHub.pdf')
if (existsSync(pdf)) {
  const pages = (readFileSync(pdf, 'latin1').match(/\/Type\s*\/Page(?!s)/g) || []).length
  if (pages !== 1) errors.push(`PDF has ${pages} pages`)
  else console.log('PDF pages: 1')
}
console.log(`panels end ${r.bottom.toFixed(1)} mm, footer ${r.footTop.toFixed(1)}–${r.footBottom.toFixed(1)} mm, gap ${spare.toFixed(1)} mm`)
if (errors.length) { console.error('FAIL\n- ' + errors.join('\n- ')); process.exit(1) }
console.log('OK')
