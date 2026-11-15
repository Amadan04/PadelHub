// Screenshot a local HTML file (full page) with the repo's Playwright Chromium.
//   node shot-html.mjs <input.html> <output.png> [width] [clipHeight]
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const repo = path.resolve(here, '../../../../..')
const require = createRequire(path.join(repo, 'frontend', 'package.json'))
const { chromium } = require('@playwright/test')

const [input, output, widthArg = '1100', clipArg] = process.argv.slice(2)
const width = Number(widthArg)
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width, height: clipArg ? Number(clipArg) : 100 }, deviceScaleFactor: 1.5 })
await page.goto('file://' + path.resolve(input).replace(/\\/g, '/'), { waitUntil: 'load' })
await page.waitForTimeout(800)
await page.screenshot({ path: output, fullPage: !clipArg })
await browser.close()
console.log('rendered', output)
