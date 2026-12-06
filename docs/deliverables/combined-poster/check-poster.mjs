// Fit check for the combined COSC 412 + COSC 485 A1 poster. Fails (exit 1) if:
// - the panels come within 5 mm of the footer band, or the footer is less than 4 mm from the page edge;
// - any panel or box overflows, or the document is taller than the page;
// - any visible text is smaller than 24 pt;
// - the built PDF is not exactly one page.
// Usage (from the repo root), after building the PDF:
//   node docs/deliverables/combined-poster/check-poster.mjs
import { createRequire } from 'node:module'
import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const here = import.meta.dirname
const require = createRequire(resolve(here, '../../../frontend/package.json'))
const { chromium } = require('@playwright/test')

const PAGE_H = 841, MIN_GAP = 5, MIN_EDGE = 4, MIN_PT = 24
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: Math.round(594 / 25.4 * 96), height: Math.round(PAGE_H / 25.4 * 96) } })
await page.emulateMedia({ media: 'print' })
await page.goto(pathToFileURL(resolve(here, 'poster.html')).href, { waitUntil: 'networkidle' })
await page.evaluate(() => document.fonts.ready)
const r = await page.evaluate((minPt) => {
  const mm = (px) => px * 25.4 / 96
  const bottom = Math.max(...[...document.querySelectorAll('main > *')].map((e) => e.getBoundingClientRect().bottom))
  const overflow = [...document.querySelectorAll('.panel, .box, .member, .c, .crop, .term, .qr, footer')]
    .filter((e) => e.scrollHeight > e.clientHeight + 4 || e.scrollWidth > e.clientWidth + 4) // ~1 mm tolerance for line-box rounding
    .map((e) => e.className + ' ' + (e.textContent || '').trim().slice(0, 30))
  // smallest font size used by any element that directly holds visible text
  const small = []
  let minSeen = Infinity
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (!n.textContent.trim()) continue
    const el = n.parentElement
    if (el.closest('script, style')) continue
    const pt = parseFloat(getComputedStyle(el).fontSize) * 72 / 96
    minSeen = Math.min(minSeen, pt)
    if (pt < minPt - 0.01) small.push(`${pt.toFixed(1)}pt "${n.textContent.trim().slice(0, 30)}"`)
  }
  const f = document.querySelector('footer').getBoundingClientRect()
  return { bottom: mm(bottom), footTop: mm(f.top), footBottom: mm(f.bottom), docH: mm(document.documentElement.scrollHeight), overflow, small, minSeen }
}, MIN_PT)
await browser.close()

const errors = []
const spare = r.footTop - r.bottom
if (spare < MIN_GAP) errors.push(`only ${spare.toFixed(1)} mm between the panels and the footer (need ${MIN_GAP})`)
if (PAGE_H - r.footBottom < MIN_EDGE) errors.push(`footer is ${(PAGE_H - r.footBottom).toFixed(1)} mm from the page edge (need ${MIN_EDGE})`)
if (r.docH > PAGE_H + 0.5) errors.push(`document is ${r.docH.toFixed(1)} mm tall (page is ${PAGE_H})`)
if (r.overflow.length) errors.push(`overflowing elements: ${r.overflow.join(' | ')}`)
if (r.small.length) errors.push(`text below ${MIN_PT} pt: ${r.small.join(', ')}`)

const pdf = resolve(here, 'PadelHub-Poster-COSC412-COSC485-A1.pdf')
if (existsSync(pdf)) {
  const pages = (readFileSync(pdf, 'latin1').match(/\/Type\s*\/Page(?!s)/g) || []).length
  if (pages !== 1) errors.push(`PDF has ${pages} pages`)
  else console.log('PDF pages: 1')
} else console.log('PDF not built yet: page count not checked')
console.log(`panels end ${r.bottom.toFixed(1)} mm, footer ${r.footTop.toFixed(1)}–${r.footBottom.toFixed(1)} mm, gap ${spare.toFixed(1)} mm, smallest text ${r.minSeen.toFixed(1)} pt`)
if (errors.length) { console.error('FAIL\n- ' + errors.join('\n- ')); process.exit(1) }
console.log('OK')
