import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Locator, type Page } from '@playwright/test'
import { apiLogin, bearer, findFree, hhmm, login, PASSWORD, projectDate } from './helpers'

// Acceptance 12 (spec/07): keyboard only, search → book → pay → cancel without a mouse; axe shows 0 critical or
// serious issues on every route.

const SAAR = 'saar-padel-club'

/** Press Tab until `target` (or something inside it) has focus. */
async function tabTo(page: Page, target: Locator, max = 120) {
  const handle = await target.elementHandle()
  for (let i = 0; i < max; i++) {
    const on = await page.evaluate(
      (el) => !!el && (el === document.activeElement || el.contains(document.activeElement)),
      handle,
    )
    if (on) return
    await page.keyboard.press('Tab')
  }
  throw new Error(`Tab never reached ${String(target)}`)
}

test('AC12 keyboard only: search, book, pay by card and cancel', async ({ page, request }, info) => {
  test.setTimeout(120_000)
  const email = 'ahmed.k@padelhub.bh'
  const date = projectDate(info)
  const free = await findFree(request, SAAR, date, { skip: 2 })
  const time = hhmm(free.slotStart)

  // log in
  await page.goto('/login')
  await tabTo(page, page.getByLabel('Email'))
  await page.keyboard.type(email)
  await tabTo(page, page.getByLabel('Password', { exact: true }))
  await page.keyboard.type(PASSWORD)
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/play/)

  // search: date and time in the URL (as from a link), then the Northern filter by keyboard
  await page.goto(`/play?date=${date}&time=${time}`)
  const northern = page.getByRole('button', { name: 'Northern', exact: true })
  await tabTo(page, northern)
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/gov=Northern/)
  const chip = page.getByRole('button', { name: `${time} at Saar Padel Club` })
  await tabTo(page, chip)
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/clubs\/saar-padel-club\?.*slot=/)

  // pick the court with the arrow keys, then Continue
  const courts = page.getByRole('radiogroup', { name: 'Court' })
  await tabTo(page, courts)
  const target = courts.getByRole('radio', { name: new RegExp(`Court ${free.courtNumber}$`) })
  for (let i = 0; i < 8 && (await target.getAttribute('aria-checked')) !== 'true'; i++) {
    await page.keyboard.press('ArrowRight')
    // let the move land (focus + aria-checked) before deciding whether to press again
    await page.waitForFunction(() => document.activeElement?.getAttribute('aria-checked') === 'true')
  }
  await expect(target).toHaveAttribute('aria-checked', 'true')
  const cont = page.getByRole('button', { name: 'Continue' })
  await tabTo(page, cont)
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: "Who's playing?" })).toBeVisible()

  // pay in full by card
  const pay = page.getByRole('button', { name: /^Confirm & pay/ })
  await tabTo(page, pay)
  await page.keyboard.press('Enter')
  const sheet = page.getByRole('dialog')
  await expect(sheet.getByLabel('Card number')).toBeFocused()
  await page.keyboard.type('4242424242424242')
  await tabTo(page, sheet.getByLabel(/Expiry/))
  await page.keyboard.type('1230')
  await tabTo(page, sheet.getByLabel('CVC'))
  await page.keyboard.type('123')
  await tabTo(page, sheet.getByLabel('Name on card'))
  await page.keyboard.type('Ahmed Kamal')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/bookings\/[0-9a-f]+\/confirmed/)
  const id = /\/bookings\/([0-9a-f]+)\/confirmed/.exec(page.url())![1]!

  // cancel from My bookings
  await page.goto(`/bookings?open=${id}`)
  const card = page.locator(`#booking-${id}`)
  await expect(card).toBeFocused()
  await tabTo(page, card.getByRole('button', { name: 'Cancel booking' }))
  await page.keyboard.press('Enter')
  const cancel = page.getByRole('dialog')
  await tabTo(page, cancel.getByRole('button', { name: 'Yes, cancel it' }))
  await page.keyboard.press('Enter')
  await expect(page.getByText('Cancelled. Slot released, waitlist notified.')).toBeVisible()
  const token = await apiLogin(request, email)
  const b = (await (await request.get(`/api/v1/bookings/${id}`, { headers: bearer(token) })).json()) as {
    status: string
  }
  expect(b.status).toBe('cancelled')
})

// ---------- axe on every route ----------

/**
 * Each route gets its own browser context with the logged-in state copied over, so nothing carries between pages.
 * Headless Firefox's software WebGL crashes its content process when axe walks a page while the 3D court renders
 * (docs/challenges.md), so in Firefox only the sweep reports a 2 GB device: the app's own low-memory path shows the
 * static poster instead of the canvas. Chromium and WebKit still scan the live 3D pages.
 */
async function sweep(page: Page, routes: string[], init?: () => void) {
  const problems: string[] = []
  const use = test.info().project.use
  const state = await page.context().storageState()
  const browser = page.context().browser()!
  for (const r of routes) {
    const ctx = await browser.newContext({
      storageState: state,
      baseURL: use.baseURL,
      viewport: use.viewport,
      userAgent: use.userAgent,
      deviceScaleFactor: use.deviceScaleFactor,
      hasTouch: use.hasTouch,
      ignoreHTTPSErrors: use.ignoreHTTPSErrors,
      ...(use.isMobile ? { isMobile: true } : {}),
    })
    if (init) await ctx.addInitScript(init)
    if (browser.browserType().name() === 'firefox') {
      await ctx.addInitScript(() =>
        Object.defineProperty(Navigator.prototype, 'deviceMemory', { get: () => 2, configurable: true }),
      )
    }
    const tab = await ctx.newPage()
    await tab.goto(r)
    await expect(tab.getByRole('heading', { level: 1 }).first(), `h1 on ${r}`).toBeVisible({
      timeout: 15_000,
    })
    await tab.waitForLoadState('networkidle').catch(() => undefined)
    const res = await test.step(`axe ${r}`, () =>
      new AxeBuilder({ page: tab })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze())
    for (const v of res.violations.filter((x) => x.impact === 'critical' || x.impact === 'serious')) {
      problems.push(
        `${r} ${v.id} (${v.impact}): ${v.nodes
          .map((n) => n.target.join(' '))
          .slice(0, 3)
          .join(' | ')}`,
      )
    }
    await ctx.close()
  }
  expect(problems).toEqual([])
}

test('axe: public and auth routes', async ({ page }) => {
  test.setTimeout(360_000)
  await sweep(
    page,
    [
      '/',
      '/welcome?step=1',
      '/login',
      '/register',
      '/forgot-password',
      '/reset-password?token=not-a-real-token',
      '/verify-email?token=not-a-real-token',
      '/terms',
      '/privacy',
      '/play',
      `/clubs/${SAAR}`,
      '/invite/not-a-real-token',
      '/b/PH-ZZZZ',
      '/no-such-page',
    ],
    () => localStorage.setItem('ph_onboarded', '1'),
  )
})

test('axe: player routes', async ({ page, request }, info) => {
  test.setTimeout(360_000)
  const email = 'hussain@padelhub.bh'
  const token = await apiLogin(request, email)
  const list = (await (
    await request.get('/api/v1/bookings?scope=past&limit=20', { headers: bearer(token) })
  ).json()) as { items: Array<{ id: string }> }
  const past = list.items[0]!.id
  const free = await findFree(request, SAAR, projectDate(info))
  await login(page, email)
  await sweep(page, [
    '/play',
    `/clubs/${SAAR}?date=${free.date}`,
    `/clubs/${SAAR}/book?date=${free.date}&slot=${encodeURIComponent(free.slotStart)}&court=${free.courtNumber}`,
    '/bookings',
    '/bookings?tab=past',
    `/bookings/${past}/confirmed`,
    `/bookings/${past}/review`,
    '/alerts',
    '/me',
  ])
})

test('axe: manager routes', async ({ page }) => {
  test.setTimeout(360_000)
  await login(page, 'mariam@saarpadel.bh', /\/manager/)
  await sweep(page, [
    '/manager',
    '/manager/reports',
    ...['profile', 'courts', 'hours', 'pricing', 'special', 'maintenance', 'policies'].map(
      (s) => `/manager/club/${s}`,
    ),
  ])
})

test('axe: admin routes', async ({ page }) => {
  test.setTimeout(360_000)
  await login(page, 'ziyad@padelhub.bh', /\/admin/)
  await sweep(page, [
    '/admin/clubs',
    '/admin/clubs?status=approved',
    '/admin/users',
    '/admin/reviews',
    '/admin/audit',
  ])
})
