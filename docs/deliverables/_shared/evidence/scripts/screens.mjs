// App screenshots for the course reports, against the LOCAL dev stack only (Vite on 127.0.0.1:5173, API in
// Docker, `seed --reset` data, RATE_LIMIT_ENABLED=false). Desktop 1440x900, mobile 390x844 (-mobile suffix).
//
//   node screens.mjs [scene ...]        (no scene = all)
//
// Resolves Playwright from frontend/node_modules. Demo password from the seed (docs/getting-started.md).
import { createRequire } from 'node:module'
import path from 'node:path'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const shared = path.resolve(here, '../..')
const repo = path.resolve(shared, '../../..')
const require = createRequire(path.join(repo, 'frontend', 'package.json'))
const { chromium } = require('@playwright/test')

const BASE = process.env.APP_URL ?? 'http://127.0.0.1:5173'
if (!/127\.0\.0\.1|localhost/.test(BASE)) throw new Error('local stack only')
const PW = process.env.DEMO_PASSWORD ?? 'PadelHub2026'
const OUT = path.join(shared, 'screenshots')
const DESK = { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }
const MOB = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }
const log = []

const browser = await chromium.launch({
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})

async function ctx(kind = 'desk') {
  const c = await browser.newContext({ ...(kind === 'mob' ? MOB : DESK), baseURL: BASE, locale: 'en-GB', timezoneId: 'Asia/Bahrain', reducedMotion: 'reduce' })
  const p = await c.newPage()
  p.setDefaultTimeout(20_000)
  return { c, p }
}
async function settle(p, ms = 1200) {
  await p.waitForLoadState('networkidle').catch(() => {})
  await p.waitForTimeout(ms)
}
async function shot(p, name, opts = {}) {
  const file = path.join(OUT, `${name}.png`)
  await p.screenshot({ path: file, fullPage: opts.full ?? false, timeout: 90_000, ...(opts.clip ? { clip: opts.clip } : {}) })
  log.push({ name, url: p.url().replace(BASE, ''), viewport: p.viewportSize() })
  console.log('shot', name, p.url().replace(BASE, ''))
}
async function login(p, email) {
  await p.context().clearCookies()
  await p.goto('/login')
  await p.getByLabel(/Email/).first().fill(email)
  await p.getByLabel('Password', { exact: true }).fill(PW)
  await p.getByRole('button', { name: /^Log in$/ }).click()
  await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 20_000 })
  await settle(p, 500)
}
const both = async (fn) => {
  for (const kind of ['desk', 'mob']) {
    const { c, p } = await ctx(kind)
    try {
      await fn(p, kind === 'mob' ? '-mobile' : '', kind)
    } finally {
      await c.close()
    }
  }
}
const one = async (fn, kind = 'desk') => {
  const { c, p } = await ctx(kind)
  try {
    await fn(p)
  } finally {
    await c.close()
  }
}
const ymd = (offset) => new Date(Date.now() + 3 * 3600_000 + offset * 86_400_000).toISOString().slice(0, 10)
async function api(p, method, url, token, data) {
  const r = await p.request.fetch(BASE + url, {
    method,
    headers: { 'X-Requested-With': 'fetch', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(method !== 'GET' ? { 'Idempotency-Key': `shots-${Date.now()}-${Math.random()}` } : {}) },
    ...(data ? { data } : {}),
  })
  const t = await r.text()
  try {
    return { status: r.status(), body: JSON.parse(t) }
  } catch {
    return { status: r.status(), body: t }
  }
}
async function token(p, email) {
  return (await api(p, 'POST', '/api/v1/auth/login', null, { identifier: email, password: PW })).body.accessToken
}
async function freeCell(p, slug, date, skip = 0) {
  const a = (await api(p, 'GET', `/api/v1/clubs/${slug}/availability?date=${date}`)).body
  const found = []
  a.slots.forEach((s, j) => {
    a.courts.forEach((c, i) => {
      if (a.cells[i]?.[j]?.status === 'free') found.push({ date, slotStart: s.start, courtNumber: c.number, courtId: c.id, price: a.cells[i][j].price })
    })
  })
  return found[skip]
}
const bookUrl = (slug, c) => `/clubs/${slug}/book?date=${c.date}&slot=${encodeURIComponent(c.slotStart)}&court=${c.courtNumber}`

const SCENES = {
  async xss() {
    await one(async (p) => {
      await p.goto('/clubs/saar-padel-club')
      await settle(p, 2500)
      const el = p.getByText('Great courts!', { exact: false }).first()
      await el.scrollIntoViewIfNeeded()
      await p.waitForTimeout(600)
      await shot(p, '60-xss-review-rendered-as-text')
    })
  },
  async home() {
    await both(async (p, s) => {
      await p.goto('/')
      await settle(p, 3500)
      await shot(p, `01-home${s}`)
    })
  },
  async register() {
    await both(async (p, s) => {
      await p.goto('/register')
      await settle(p)
      const pw = p.getByLabel('Password', { exact: true })
      await pw.fill('padel2026')
      await p.waitForTimeout(400)
      await shot(p, `02-register-password-weak${s}`)
      await pw.fill('Sunset-Rally-2026')
      await p.waitForTimeout(400)
      await pw.scrollIntoViewIfNeeded()
      await shot(p, `02-register-password-strong${s}`)
    })
  },
  async login() {
    await both(async (p, s) => {
      await p.goto('/login')
      await settle(p)
      await shot(p, `03-login${s}`)
    })
    await one(async (p) => {
      await p.goto('/login')
      await settle(p)
      await p.getByLabel(/Email/).first().fill('yousif@padelhub.bh')
      for (let i = 0; i < 2; i++) {
        await p.getByLabel('Password', { exact: true }).fill(`not-my-password-${i}`)
        await p.getByRole('button', { name: /^Log in$/ }).click()
        await p.waitForTimeout(1200)
      }
      await shot(p, '03-login-wrong-tries-warning')
    })
    // reset yousif's failure counter with a good login, so the lockout never triggers for later scenes
    await one(async (p) => login(p, 'yousif@padelhub.bh'))
  },
  async play() {
    await both(async (p, s) => {
      await login(p, 'noor@padelhub.bh')
      await p.goto('/play')
      await settle(p, 9000)
      await shot(p, `04-play${s}`)
      await shot(p, `04-play-full${s}`, { full: true })
    })
  },
  async search() {
    await both(async (p, s) => {
      await login(p, 'noor@padelhub.bh')
      await p.goto('/play')
      await settle(p, 1500)
      await p.locator('#club-search').fill('Saar')
      await settle(p, 1500)
      await p.locator('#club-search').scrollIntoViewIfNeeded()
      await shot(p, `05-search-results${s}`)
    })
  },
  async club() {
    await both(async (p, s) => {
      await login(p, 'noor@padelhub.bh')
      await p.goto(`/clubs/saar-padel-club?date=${ymd(2)}`)
      await settle(p, 11000)
      await shot(p, `06-club-page-3d-court${s}`)
      await shot(p, `06-club-page-full${s}`, { full: true })
    })
  },
  async slot() {
    await both(async (p, s) => {
      await login(p, 'noor@padelhub.bh')
      const date = ymd(2)
      const f = await freeCell(p, 'saar-padel-club', date)
      const t = new Date(Date.parse(f.slotStart) + 3 * 3600_000).toISOString().slice(11, 16)
      await p.goto(`/clubs/saar-padel-club?date=${date}`)
      await settle(p, 10000)
      await p.getByRole('radiogroup', { name: 'Time' }).getByRole('radio', { name: new RegExp(`^${t}`) }).click()
      await p.waitForTimeout(800)
      await p.getByRole('radiogroup', { name: 'Court' }).getByRole('radio', { name: new RegExp(`Court ${f.courtNumber}$`) }).click()
      await settle(p, 4000)
      if (s) await p.locator('canvas').first().scrollIntoViewIfNeeded()
      await shot(p, `07-slot-selected${s}`)
    })
  },
  async checkout() {
    // booking with two invitees and the exact cost split, then confirm with a card -> confirmation page
    await both(async (p, s, kind) => {
      await login(p, 'yousif@padelhub.bh')
      const f = await freeCell(p, 'saar-padel-club', ymd(kind === 'mob' ? 4 : 3), 0)
      await p.goto(bookUrl('saar-padel-club', f))
      await settle(p, 1500)
      const chips = p.getByRole('group', { name: 'Recent players' }).getByRole('button')
      await chips.nth(0).click()
      await chips.nth(1).click()
      await p.waitForTimeout(600)
      await shot(p, `08-checkout-invites-cost-split${s}`)
      await shot(p, `08-checkout-full${s}`, { full: true })
      await p.getByRole('button', { name: /^Confirm & pay/ }).click()
      const sheet = p.getByRole('dialog')
      await sheet.getByLabel('Card number').fill('4242 4242 4242 4242')
      await sheet.getByLabel(/Expiry/).fill('12/30')
      await sheet.getByLabel('CVC').fill('123')
      await sheet.getByLabel('Name on card').fill('Yousif Jaber')
      await p.waitForTimeout(400)
      await shot(p, `09-checkout-card-sheet${s}`)
      await sheet.getByRole('button', { name: /^Pay BHD/ }).click()
      await p.waitForURL(/\/bookings\/[0-9a-f]+\/confirmed/, { timeout: 20_000 })
      await settle(p, 2500)
      await shot(p, `10-booking-confirmed${s}`)
    })
  },
  async declined() {
    await one(async (p) => {
      await login(p, 'maryam@padelhub.bh')
      const f = await freeCell(p, 'saar-padel-club', ymd(5), 2)
      await p.goto(bookUrl('saar-padel-club', f))
      await settle(p, 1500)
      await p.getByRole('button', { name: /^Confirm & pay/ }).click()
      const sheet = p.getByRole('dialog')
      await sheet.getByLabel('Card number').fill('4000 0000 0000 0002')
      await sheet.getByLabel(/Expiry/).fill('12/30')
      await sheet.getByLabel('CVC').fill('123')
      await sheet.getByLabel('Name on card').fill('Maryam Nasser')
      await sheet.getByRole('button', { name: /^Pay BHD/ }).click()
      await sheet.getByRole('alert').waitFor()
      await p.waitForTimeout(500)
      await shot(p, '11-card-declined-nothing-booked')
    })
  },
  async bookings() {
    await both(async (p, s) => {
      await login(p, 'noor@padelhub.bh')
      await p.goto('/bookings')
      await settle(p, 2000)
      await shot(p, `12-my-bookings${s}`)
    })
  },
  async invite() {
    // fatima invites noor (API), noor sees and accepts the invitation in Alerts
    await both(async (p, s, kind) => {
      const ft = await token(p, 'fatima@padelhub.bh')
      const found = (await api(p, 'GET', '/api/v1/users/search?q=noor@padelhub.bh', ft)).body
      const nid = (Array.isArray(found) ? found : found.items ?? [])[0]?.id ?? (Array.isArray(found) ? found : [])[0]?.userId
      const f = await freeCell(p, 'saar-padel-club', ymd(kind === 'mob' ? 6 : 5), 1)
      const r = await api(p, 'POST', '/api/v1/bookings', ft, { courtId: f.courtId, slotStart: f.slotStart, payMode: 'at_club', invitees: [{ userId: nid }] })
      if (r.status !== 201) console.log('invite booking failed', r.status, JSON.stringify(r.body).slice(0, 200))
      await login(p, 'noor@padelhub.bh')
      await p.goto('/alerts')
      await settle(p, 2000)
      await shot(p, `13-notifications-invitation${s}`)
      const accept = p.getByRole('button', { name: /^Accept/ }).first()
      if (await accept.count()) {
        await accept.click()
        await settle(p, 1500)
        await shot(p, `14-invitation-accept${s}`)
        const confirm = p.getByRole('dialog').getByRole('button', { name: /Accept|Join|Confirm/ }).first()
        if (await confirm.count()) {
          await confirm.click()
          await settle(p, 1500)
          await shot(p, `14-invitation-accepted${s}`)
        }
      }
    })
  },
  async cancel() {
    await both(async (p, s, kind) => {
      const ht = await token(p, 'hussain@padelhub.bh')
      const f = await freeCell(p, 'saar-padel-club', ymd(kind === 'mob' ? 7 : 6), 0)
      const r = await api(p, 'POST', '/api/v1/bookings', ht, { courtId: f.courtId, slotStart: f.slotStart, payMode: 'at_club' })
      await login(p, 'hussain@padelhub.bh')
      await p.goto('/bookings')
      await settle(p, 2000)
      const card = p.locator(`text=${r.body.code}`).first()
      if (await card.count()) await card.scrollIntoViewIfNeeded()
      const btn = p.getByRole('button', { name: /^Cancel/ }).first()
      await btn.click()
      await settle(p, 1000)
      await shot(p, `15-cancel-booking-sheet${s}`)
      const dlg = p.getByRole('dialog')
      const yes = dlg.getByRole('button', { name: /Cancel booking|Yes|Confirm/ }).last()
      await yes.click()
      await settle(p, 1500)
      await shot(p, `15-cancel-booking-done${s}`)
    })
  },
  async waitlist() {
    // fill every court of one slot (API) so the slot is full, then a player joins the waitlist in the UI
    await both(async (p, s, kind) => {
      const date = ymd(kind === 'mob' ? 10 : 9)
      const a = (await api(p, 'GET', `/api/v1/clubs/saar-padel-club/availability?date=${date}`)).body
      const j = a.slots.findIndex((sl, jj) => a.courts.every((_, i) => a.cells[i][jj].status === 'free'))
      const players = ['ali@padelhub.bh', 'fatima@padelhub.bh', 'hussain@padelhub.bh', 'maryam@padelhub.bh', 'yousif@padelhub.bh']
      for (let i = 0; i < a.courts.length; i++) {
        const t = await token(p, players[i % players.length])
        const r = await api(p, 'POST', '/api/v1/bookings', t, { courtId: a.courts[i].id, slotStart: a.slots[j].start, payMode: 'at_club' })
        if (r.status !== 201) console.log('fill failed', r.status, JSON.stringify(r.body).slice(0, 160))
      }
      const t = new Date(Date.parse(a.slots[j].start) + 3 * 3600_000).toISOString().slice(11, 16)
      await login(p, 'noor@padelhub.bh')
      await p.goto(`/clubs/saar-padel-club?date=${date}`)
      await settle(p, 3000)
      await p.getByRole('radiogroup', { name: 'Time' }).getByRole('radio', { name: new RegExp(`^${t}`) }).click()
      await settle(p, 1500)
      await shot(p, `16-waitlist-slot-full${s}`)
      const join = p.getByRole('button', { name: /waitlist|Notify me/i }).first()
      if (await join.count()) {
        await join.click()
        await settle(p, 1500)
        await shot(p, `16-waitlist-joined${s}`)
      } else console.log('no waitlist button found')
    })
  },
  async alerts() {
    await both(async (p, s) => {
      await login(p, 'noor@padelhub.bh')
      await p.goto('/alerts')
      await settle(p, 2000)
      await shot(p, `17-notifications${s}`)
    })
  },
  async profile() {
    await both(async (p, s) => {
      await login(p, 'noor@padelhub.bh')
      await p.goto('/me')
      await settle(p, 2000)
      await shot(p, `18-profile-avatar${s}`)
      await shot(p, `18-profile-full${s}`, { full: true })
    })
  },
  async manager() {
    await one(async (p) => {
      await login(p, 'mariam@saarpadel.bh')
      await p.goto('/manager')
      await settle(p, 2500)
      await shot(p, '20-manager-daily-schedule')
      await shot(p, '20-manager-daily-schedule-full', { full: true })
      for (const [sec, n] of [['courts', '21-manager-courts'], ['pricing', '22-manager-pricing'], ['hours', '23-manager-hours'], ['profile', '24-manager-club-profile'], ['special', '25-manager-special-schedules'], ['maintenance', '26-manager-maintenance']]) {
        await p.goto(`/manager/club/${sec}`)
        await settle(p, 1500)
        await shot(p, n)
      }
      await p.goto('/manager/reports')
      await settle(p, 2500)
      await shot(p, '27-manager-reports')
      await shot(p, '27-manager-reports-full', { full: true })
      const dl = p.getByRole('link', { name: /CSV|Export|Download/i }).or(p.getByRole('button', { name: /CSV|Export|Download/i })).first()
      if (await dl.count()) {
        const [download] = await Promise.all([p.waitForEvent('download', { timeout: 15_000 }), dl.click()])
        const target = path.join(shared, 'evidence', 'manager-report-export.csv')
        await download.saveAs(target)
        console.log('csv saved', target, fs.statSync(target).size, 'bytes')
      } else console.log('no CSV control found')
    })
    await one(async (p) => {
      await login(p, 'mariam@saarpadel.bh')
      await p.goto('/manager')
      await settle(p, 2500)
      await shot(p, '20-manager-daily-schedule-mobile')
    }, 'mob')
  },
  async admin() {
    await one(async (p) => {
      await login(p, 'ziyad@padelhub.bh')
      await p.goto('/admin')
      await settle(p, 2500)
      await shot(p, '30-admin-console')
      for (const tab of ['clubs', 'users', 'reviews', 'audit']) {
        await p.goto(`/admin/${tab}`)
        await settle(p, 2000)
        await shot(p, `31-admin-${tab}`)
      }
      await p.goto('/admin/audit')
      await settle(p, 2000)
      await shot(p, '32-admin-audit-log-full', { full: true })
    })
  },
}

const wanted = process.argv.slice(2)
for (const name of wanted.length ? wanted : Object.keys(SCENES).filter((n) => n !== 'xss')) {
  try {
    await SCENES[name]()
  } catch (e) {
    console.log(`SCENE ${name} FAILED: ${e.message.split('\n')[0]}`)
  }
}
await browser.close()
fs.writeFileSync(path.join(shared, 'evidence', `screens-log-${Date.now()}.json`), JSON.stringify(log, null, 2))
