// Build the trifold poster into a one-page PDF, exactly 48 in wide x 36 in tall, no margins.
// Uses Playwright Chromium from frontend/, like _shared/build-pdf.mjs.
// Usage (from the repo root): node docs/deliverables/combined-poster/build-trifold.mjs
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const here = import.meta.dirname
const require = createRequire(resolve(here, '../../../frontend/package.json'))
const { chromium } = require('@playwright/test')

const input = resolve(here, 'poster-trifold.html')
const output = resolve(here, 'PadelHub-Poster-Trifold-48x36in.pdf')
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 48 * 96, height: 36 * 96 } })
await page.emulateMedia({ media: 'print' })
await page.goto(pathToFileURL(input).href, { waitUntil: 'networkidle' })
await page.evaluate(() => document.fonts.ready)
await page.pdf({
  path: output,
  width: '48in',
  height: '36in',
  printBackground: true,
  preferCSSPageSize: false,
  displayHeaderFooter: false,
  margin: { top: '0', bottom: '0', left: '0', right: '0' },
})
await browser.close()
console.log('wrote', output)
