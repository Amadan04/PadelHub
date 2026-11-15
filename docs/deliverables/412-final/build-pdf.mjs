// Local copy of _shared/build-pdf.mjs that also prints a running header (the 412 brief asks for headers and footers).
// Build a deliverable's HTML source into a PDF with page numbers (Playwright Chromium from frontend/).
// Usage: node docs/deliverables/_shared/build-pdf.mjs <input.html> <output.pdf> "<running footer text>" [A4|A1|A0]
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const require = createRequire(resolve(import.meta.dirname, '../../../frontend/package.json'))
const { chromium } = require('@playwright/test')

const [input, output, footer = '', format = 'A4', header = ''] = process.argv.slice(2)
if (!input || !output) {
  console.error('usage: build-pdf.mjs <input.html> <output.pdf> "<footer>" [A4|A1|A0]')
  process.exit(1)
}
const sizes = { A4: null, A1: { width: '594mm', height: '841mm' }, A0: { width: '841mm', height: '1189mm' } }
const browser = await chromium.launch()
const page = await browser.newPage()
await page.goto(pathToFileURL(resolve(input)).href, { waitUntil: 'networkidle' })
await page.evaluate(() => document.fonts.ready)
const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c])
const poster = format !== 'A4'
await page.pdf({
  path: output,
  ...(poster ? sizes[format] : { format: 'A4' }),
  printBackground: true,
  preferCSSPageSize: false,
  displayHeaderFooter: !poster,
  headerTemplate: poster || !header
    ? '<span></span>'
    : `<div style="width:calc(100% - 36mm);font:10px Arial,sans-serif;color:#5b6573;display:flex;justify-content:space-between;border-bottom:0.5px solid #d9dee6;padding-bottom:2px;margin:0 18mm">
         <span>${esc(header.split('|')[0] || '')}</span><span>${esc(header.split('|')[1] || '')}</span></div>`,
  footerTemplate: poster
    ? '<span></span>'
    : `<div style="width:100%;font:10px Arial,sans-serif;color:#5b6573;padding:0 18mm;display:flex;justify-content:space-between">
         <span>${esc(footer)}</span><span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span></div>`,
  margin: poster ? { top: '0', bottom: '0', left: '0', right: '0' } : { top: '18mm', bottom: '20mm', left: '18mm', right: '18mm' },
})
await browser.close()
console.log('wrote', output)
