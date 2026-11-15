// Logged-out audit of the DEPLOYED public pages (no login, read-only):
//  - screenshots at desktop 1440x900 and mobile 390x844  -> screenshots/9x-deployed-*.png
//  - axe-core (WCAG 2.0/2.1/2.2 A+AA + best-practice) per page and viewport -> evidence/axe/deployed-*.json
//  - post-JavaScript DOM (page.content()) for the W3C Nu checker -> evidence/w3c/dom-*.html
//
//   node docs/deliverables/_shared/evidence/scripts/deployed-public-audit.mjs
import { createRequire } from 'node:module'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const shared = path.resolve(here, '../..')
const repo = path.resolve(shared, '../../..')
const require = createRequire(path.join(repo, 'frontend', 'package.json'))
const { chromium } = require('@playwright/test')
const { AxeBuilder } = require('@axe-core/playwright')

const BASE = process.env.BASE_URL ?? 'https://padelhub.devziyad.top'
// re-runs write to their own folders so earlier evidence is kept: EVIDENCE_DIR=<dir> SHOT_DIR=<dir>
const EV = process.env.EVIDENCE_DIR ? path.resolve(process.env.EVIDENCE_DIR) : path.join(shared, 'evidence')
const SHOTS = process.env.SHOT_DIR ? path.resolve(process.env.SHOT_DIR) : path.join(shared, 'screenshots')
const pages = [
  { n: '90', name: 'home', path: '/' },
  { n: '91', name: 'login', path: '/login' },
  { n: '92', name: 'register', path: '/register' },
  { n: '93', name: 'club', path: '/clubs/saar-padel-club' },
  { n: '94', name: 'play', path: '/play' },
  { n: '95', name: 'privacy', path: '/privacy', noShot: true },
  { n: '96', name: 'terms', path: '/terms', noShot: true },
]
// optional second /play state, e.g. PLAY_FREE_QUERY='date=2026-11-16&time=18:00' (a time with free courts -> club cards)
if (process.env.PLAY_FREE_QUERY) pages.push({ n: '94', name: 'play-free', path: '/play?' + process.env.PLAY_FREE_QUERY })
const viewports = {
  desktop: { viewport: { width: 1440, height: 900 } },
  mobile: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 },
}
fs.mkdirSync(path.join(EV, 'axe'), { recursive: true })
fs.mkdirSync(path.join(EV, 'w3c'), { recursive: true })
fs.mkdirSync(SHOTS, { recursive: true })

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const summary = []
for (const [vp, opts] of Object.entries(viewports)) {
  const ctx = await browser.newContext({ ...opts, reducedMotion: 'no-preference' })
  for (const p of pages) {
    const page = await ctx.newPage()
    const consoleErrors = []
    page.on('console', (m) => m.type() === 'error' && consoleErrors.push(m.text()))
    page.on('pageerror', (e) => consoleErrors.push('pageerror: ' + e.message))
    const resp = await page.goto(BASE + p.path, { waitUntil: 'networkidle', timeout: 60_000 })
    await page.waitForTimeout(2500)
    const finalUrl = page.url()
    if (!p.noShot) {
      const file = `${p.n}-deployed-${p.name}${vp === 'mobile' ? '-mobile' : ''}.png`
      await page.screenshot({ path: path.join(SHOTS, file) })
    }
    if (vp === 'desktop') fs.writeFileSync(path.join(EV, 'w3c', `dom-${p.name}.html`), await page.content())
    const axe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
      .analyze()
    fs.writeFileSync(path.join(EV, 'axe', `deployed-${p.name}-${vp}.json`), JSON.stringify(axe, null, 2))
    const byImpact = { critical: 0, serious: 0, moderate: 0, minor: 0 }
    for (const v of axe.violations) byImpact[v.impact] = (byImpact[v.impact] ?? 0) + 1
    summary.push({
      page: p.path,
      viewport: vp,
      status: resp?.status(),
      finalUrl,
      passes: axe.passes.length,
      incomplete: axe.incomplete.length,
      violations: axe.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, help: v.help, targets: v.nodes.slice(0, 5).map((n) => n.target.join(' ')) })),
      byImpact,
      consoleErrors,
    })
    console.log(vp, p.path, resp?.status(), '->', finalUrl, 'violations', axe.violations.length, JSON.stringify(byImpact), 'console errors', consoleErrors.length)
    await page.close()
  }
  await ctx.close()
}
await browser.close()
fs.writeFileSync(path.join(EV, 'axe', 'deployed-axe-summary.json'), JSON.stringify({ base: BASE, date: new Date().toISOString(), axeVersion: createRequire(require.resolve('@axe-core/playwright'))('axe-core/package.json').version, results: summary }, null, 2))
