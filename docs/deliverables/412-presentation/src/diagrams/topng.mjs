// Render SVG files to PNG at 2x with Playwright Chromium (from the frontend's node_modules).
// usage: node topng.mjs <svg> [<svg> ...]   -> writes <name>.png next to each svg
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const require = createRequire('C:/Users/abdul/PadelHub/frontend/package.json')
const { chromium } = require('@playwright/test')

const browser = await chromium.launch()
for (const file of process.argv.slice(2)) {
  const svg = readFileSync(file, 'utf8')
  const m = svg.match(/viewBox="0 0 (\d+(?:\.\d+)?) (\d+(?:\.\d+)?)"/)
  const width = Math.ceil(Number(m[1]))
  const height = Math.ceil(Number(m[2]))
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2 })
  await page.goto(pathToFileURL(file).href)
  await page.screenshot({ path: file.replace(/\.svg$/, '.png'), clip: { x: 0, y: 0, width, height } })
  await page.close()
  console.log('png', file.replace(/\.svg$/, '.png'))
}
await browser.close()
