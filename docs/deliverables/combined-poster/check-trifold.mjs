// Checks for the 48 x 36 in landscape trifold poster. Fails (exit 1) if:
// - the built PDF is not exactly one page of 48 x 36 in (3456 x 2592 pt);
// - any content comes within 0.4 in of either fold line (12 in and 36 in from the left edge);
// - any panel or box overflows, or anything sits outside the page;
// - any visible text is smaller than 28 pt;
// - any placed raster image prints below 72 dpi (below 100 dpi is reported as a warning).
// Usage (from the repo root), after building the PDF:
//   node docs/deliverables/combined-poster/check-trifold.mjs
import { createRequire } from 'node:module'
import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const here = import.meta.dirname
const require = createRequire(resolve(here, '../../../frontend/package.json'))
const { chromium } = require('@playwright/test')

const W_IN = 48, H_IN = 36, FOLDS = [12, 36], CLEAR = 0.4, MIN_PT = 28, MIN_DPI = 72, GOOD_DPI = 100
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: W_IN * 96, height: H_IN * 96 } })
await page.emulateMedia({ media: 'print' })
await page.goto(pathToFileURL(resolve(here, 'poster-trifold.html')).href, { waitUntil: 'networkidle' })
await page.evaluate(() => document.fonts.ready)
const r = await page.evaluate(({ W_IN, H_IN, FOLDS, CLEAR, MIN_PT }) => {
  const IN = 96
  const label = (e) => (e.id ? '#' + e.id : e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.split(' ')[0] : '')) +
    ' "' + (e.textContent || e.getAttribute('alt') || '').trim().replace(/\s+/g, ' ').slice(0, 28) + '"'
  const content = [...document.body.querySelectorAll('*')].filter((e) => {
    if (e.closest('script, style') || e.classList.contains('fold')) return false
    const r = e.getBoundingClientRect()
    return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'
  })
  // 1. folds: nothing may come within CLEAR inches of a fold
  const foldHits = []
  for (const e of content) {
    const r = e.getBoundingClientRect()
    for (const f of FOLDS) {
      if (r.left < (f + CLEAR) * IN && r.right > (f - CLEAR) * IN) foldHits.push(`${label(e)} spans ${(r.left / IN).toFixed(2)}–${(r.right / IN).toFixed(2)} in (fold ${f} in)`)
    }
  }
  // nearest content edge to each fold, for the report
  const clearance = FOLDS.map((f) => {
    let best = Infinity
    for (const e of content) {
      const r = e.getBoundingClientRect()
      if (r.right <= f * IN) best = Math.min(best, f - r.right / IN)
      else if (r.left >= f * IN) best = Math.min(best, r.left / IN - f)
    }
    return best
  })
  // 2. overflow and off-page content
  const overflow = [...document.querySelectorAll('.wing, .panel, .titleband, .box, .member, .ch, .term, .qr, .phone, .desk, .git, .dbcore, .dbcol')]
    .filter((e) => e.scrollHeight > e.clientHeight + 3 || e.scrollWidth > e.clientWidth + 3)
    .map((e) => `${label(e)} (${e.scrollWidth}x${e.scrollHeight} in ${e.clientWidth}x${e.clientHeight})`)
  const offPage = content.filter((e) => { const r = e.getBoundingClientRect(); return r.left < -0.5 || r.top < -0.5 || r.right > W_IN * IN + 0.5 || r.bottom > H_IN * IN + 0.5 }).map(label)
  const wingSlack = [...document.querySelectorAll('.wing')].map((w) => {
    const last = Math.max(...[...w.children].map((c) => c.getBoundingClientRect().bottom))
    return `${w.id} ends ${(last / IN).toFixed(2)} in`
  })
  // 3. smallest text
  const small = []
  let minSeen = Infinity
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (!n.textContent.trim()) continue
    const el = n.parentElement
    if (el.closest('script, style')) continue
    const pt = parseFloat(getComputedStyle(el).fontSize) * 72 / 96
    minSeen = Math.min(minSeen, pt)
    if (pt < MIN_PT - 0.01) small.push(`${pt.toFixed(1)}pt "${n.textContent.trim().slice(0, 30)}"`)
  }
  const h1 = parseFloat(getComputedStyle(document.querySelector('h1')).fontSize) * 72 / 96
  const h2 = Math.min(...[...document.querySelectorAll('h2')].map((h) => parseFloat(getComputedStyle(h).fontSize) * 72 / 96))
  // 4. effective dpi of every raster image at print size (object-fit: cover uses the larger scale)
  const images = [...document.images].filter((i) => !/\.svg(\?|$)/i.test(i.currentSrc)).map((i) => {
    const r = i.getBoundingClientRect()
    const scale = Math.max(r.width / i.naturalWidth, r.height / i.naturalHeight) // CSS px per image px
    return { src: decodeURIComponent(i.currentSrc.split('/').slice(-1)[0]), px: `${i.naturalWidth}x${i.naturalHeight}`, size: `${(r.width / IN).toFixed(2)}x${(r.height / IN).toFixed(2)} in`, dpi: Math.round(IN / scale) }
  })
  const vectors = [...document.images].filter((i) => /\.svg(\?|$)/i.test(i.currentSrc)).map((i) => decodeURIComponent(i.currentSrc.split('/').slice(-1)[0]))
  return { foldHits, clearance, overflow, offPage, wingSlack, small, minSeen, h1, h2, images, vectors,
    docW: document.documentElement.scrollWidth / IN, docH: document.documentElement.scrollHeight / IN }
}, { W_IN, H_IN, FOLDS, CLEAR, MIN_PT })
await browser.close()

const errors = [], warnings = []
if (r.foldHits.length) errors.push(`content within ${CLEAR} in of a fold:\n    ${r.foldHits.slice(0, 12).join('\n    ')}`)
if (r.overflow.length) errors.push(`overflowing elements: ${r.overflow.join(' | ')}`)
if (r.offPage.length) errors.push(`outside the page: ${r.offPage.slice(0, 8).join(' | ')}`)
if (r.docW > W_IN + 0.01 || r.docH > H_IN + 0.01) errors.push(`document is ${r.docW.toFixed(2)} x ${r.docH.toFixed(2)} in (page is ${W_IN} x ${H_IN})`)
if (r.small.length) errors.push(`text below ${MIN_PT} pt: ${r.small.join(', ')}`)
for (const i of r.images) {
  if (i.dpi < MIN_DPI) errors.push(`image below ${MIN_DPI} dpi: ${i.src} ${i.dpi} dpi`)
  else if (i.dpi < GOOD_DPI) warnings.push(`image below ${GOOD_DPI} dpi: ${i.src} ${i.dpi} dpi`)
}

const pdf = resolve(here, 'PadelHub-Poster-Trifold-48x36in.pdf')
if (existsSync(pdf)) {
  const raw = readFileSync(pdf, 'latin1')
  const pages = (raw.match(/\/Type\s*\/Page(?!s)/g) || []).length
  const boxes = [...raw.matchAll(/\/MediaBox\s*\[\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\]/g)].map((m) => [m[3] - m[1], m[4] - m[2]])
  if (pages !== 1) errors.push(`PDF has ${pages} pages (need 1)`)
  const bad = boxes.filter(([w, h]) => Math.abs(w - W_IN * 72) > 1 || Math.abs(h - H_IN * 72) > 1)
  if (!boxes.length) errors.push('PDF MediaBox not found')
  else if (bad.length) errors.push(`PDF page size ${bad[0][0]} x ${bad[0][1]} pt (need ${W_IN * 72} x ${H_IN * 72})`)
  else console.log(`PDF: ${pages} page, ${boxes[0][0] / 72} x ${boxes[0][1] / 72} in`)
} else errors.push('PDF not built yet (run build-trifold.mjs first)')

console.log(`fold clearance: ${r.clearance.map((c, i) => `${FOLDS[i]} in fold ${c.toFixed(2)} in`).join(', ')} (need ${CLEAR})`)
console.log(`layout: ${r.wingSlack.join(', ')} (page 36 in, outer margin 0.5 in)`)
console.log(`text: smallest ${r.minSeen.toFixed(1)} pt, section headings from ${r.h2.toFixed(0)} pt, title ${r.h1.toFixed(0)} pt`)
console.log('raster images (effective dpi at print size):')
for (const i of [...r.images].sort((a, b) => a.dpi - b.dpi)) console.log(`  ${String(i.dpi).padStart(4)} dpi  ${i.px.padEnd(10)} → ${i.size.padEnd(16)} ${i.src}`)
console.log(`vector images: ${[...new Set(r.vectors)].join(', ')}`)
if (warnings.length) console.log('WARN\n- ' + warnings.join('\n- '))
if (errors.length) { console.error('FAIL\n- ' + errors.join('\n- ')); process.exit(1) }
console.log('OK')
