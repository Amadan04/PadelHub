// Render a captured terminal output (text file) as a dark terminal-style HTML page and a PNG screenshot.
//
//   node render-terminal.mjs <input.txt> <output.png> "<window title>" ["$ command shown at the top"] [width]
//
// Writes <output>.html next to the PNG's source text (same basename) and the PNG itself.
// Uses the Playwright install from frontend/node_modules (no extra dependencies).
import { createRequire } from 'node:module'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const repo = path.resolve(here, '../../../../..')
const require = createRequire(path.join(repo, 'frontend', 'package.json'))
const { chromium } = require('@playwright/test')

const [input, output, title = 'terminal', command = '', widthArg = '1100'] = process.argv.slice(2)
if (!input || !output) {
  console.error('usage: node render-terminal.mjs <input.txt> <output.png> "<title>" ["$ command"] [width]')
  process.exit(2)
}
const width = Number(widthArg)
// strip ANSI colour codes; keep text exact otherwise
const raw = fs.readFileSync(input, 'utf8').replace(/\x1b\[[0-9;]*[A-Za-z]/g, '').replace(/\r\n/g, '\n')
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

// light syntax colouring for common result words, done after escaping
const colour = (s) =>
  esc(s)
    // a number glued to digits/commas/dots (e.g. "1,200 ms", "4.200") is not a status code
    .replace(/(?<![\d,.])\b(PASSED|passed|PASS|OK|ok|HEALTHY|IXSCAN|201|200|204)\b(?![,.]\d)/g, '<span class="g">$1</span>')
    .replace(/(?<![\d,.])\b(FAILED|failed|FAIL|ERROR|Error|error|COLLSCAN|500)\b(?![,.]\d)/g, '<span class="r">$1</span>')
    .replace(/(?<![\d,.])\b(409|412|422|423|429|401|403|404|400|402|skipped|SKIPPED|WARN|warning)\b(?![,.]\d)/g, '<span class="y">$1</span>')

const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(title)}</title>
<style>
  :root { color-scheme: dark; }
  body { margin: 0; padding: 24px; background: #1b1f24; font-family: 'Cascadia Mono', Consolas, 'IBM Plex Mono', monospace; }
  .win { width: ${width - 48}px; border-radius: 10px; overflow: hidden; box-shadow: 0 12px 40px rgba(0,0,0,.55); background: #0d1117; border: 1px solid #30363d; }
  .bar { display: flex; align-items: center; gap: 8px; padding: 10px 14px; background: #161b22; border-bottom: 1px solid #30363d; }
  .dot { width: 12px; height: 12px; border-radius: 50%; }
  .t { color: #8b949e; font-size: 13px; margin-left: 10px; font-family: system-ui, sans-serif; }
  pre { margin: 0; padding: 16px 18px; color: #d7dde4; font-size: 13px; line-height: 1.45; white-space: pre-wrap; word-break: break-word; }
  .cmd { color: #79c0ff; } .g { color: #3fb950; } .r { color: #ff7b72; } .y { color: #d29922; }
</style></head><body><div class="win"><div class="bar"><span class="dot" style="background:#ff5f56"></span><span class="dot" style="background:#ffbd2e"></span><span class="dot" style="background:#27c93f"></span><span class="t">${esc(title)}</span></div>
<pre>${command ? `<span class="cmd">${esc(command)}</span>\n` : ''}${colour(raw)}</pre></div></body></html>`

const htmlPath = output.replace(/\.png$/i, '.html')
fs.writeFileSync(htmlPath, html)
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width, height: 100 }, deviceScaleFactor: 1.5 })
await page.goto('file://' + path.resolve(htmlPath).replace(/\\/g, '/'))
await page.screenshot({ path: output, fullPage: true })
await browser.close()
console.log('rendered', output)
