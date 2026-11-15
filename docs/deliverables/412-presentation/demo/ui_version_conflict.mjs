// Rehearsal check for the COSC 412 demo (LOCAL stack only): two side-by-side browser windows, both logged in as
// the Saar Padel Club manager, edit the club address; window A saves first, window B then gets the
// VERSION_CONFLICT sheet ("Someone else changed these settings."). Needs `pnpm dev` running on :5173.
//
//   cd frontend && node ../docs/deliverables/412-presentation/demo/ui_version_conflict.mjs [outDir]
import { createRequire } from 'node:module'

// resolve Playwright from the frontend's node_modules (run this from frontend/)
const { chromium } = createRequire(process.cwd() + '/')('@playwright/test')

const BASE = process.env.APP_URL || 'http://127.0.0.1:5173'
if (!/localhost|127\.0\.0\.1/.test(BASE)) throw new Error('local stack only')
const out = process.argv[2] || '.'

async function login(ctx, email) {
  const p = await ctx.newPage()
  await p.setViewportSize({ width: 1280, height: 860 })
  await p.goto(`${BASE}/login`)
  await p.getByLabel('Email or username').fill(email)
  await p.getByLabel('Password', { exact: true }).fill('PadelHub2026')
  await p.getByRole('button', { name: 'Log in', exact: true }).click()
  await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 20000 })
  return p
}

const browser = await chromium.launch()
try {
  const A = await login(await browser.newContext(), 'mariam@saarpadel.bh')
  const B = await login(await browser.newContext(), 'mariam@saarpadel.bh')
  for (const p of [A, B]) await p.goto(`${BASE}/manager/club/profile`)
  for (const p of [A, B]) await p.getByLabel('Address').waitFor()
  await A.getByLabel('Address').fill('Building 101, Road 45, Saar')
  await B.getByLabel('Address').fill('Building 202, Road 45, Saar')
  await A.getByRole('button', { name: /^Save/ }).first().click()
  await A.getByText('Saved.').first().waitFor({ timeout: 10000 })
  console.log('window A: saved')
  await B.getByRole('button', { name: /^Save/ }).first().click()
  const sheet = B.getByText('Someone else changed these settings.')
  await sheet.waitFor({ timeout: 10000 })
  console.log('window B: conflict sheet shown:', await sheet.isVisible())
  await B.waitForTimeout(800) // let the sheet's open animation finish before the screenshot
  await B.screenshot({ path: `${out}/rehearsal-ui-conflict.png` })
} finally {
  await browser.close()
}
