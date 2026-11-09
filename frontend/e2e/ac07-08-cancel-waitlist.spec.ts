import { expect, test } from '@playwright/test'
import {
  apiBook,
  apiLogin,
  bahrainYmd,
  bearer,
  findFree,
  hhmm,
  ledger,
  login,
  projectDate,
  projectIndex,
} from './helpers'

// Acceptance 7–8 (spec/07): cancellation refunds and the waitlist race.

const SAAR = 'saar-padel-club'
const MANAGER = 'mariam@saarpadel.bh'
const pick = <T>(list: T[], i: number): T => list[i % list.length]!

test('AC7a cancelling 6 h or more before refunds the card in full', async ({ page, request }, info) => {
  const email = pick(
    ['noor@padelhub.bh', 'huda.r@padelhub.bh', 'omar.s@padelhub.bh', 'reem.t@padelhub.bh'],
    projectIndex(info),
  )
  const token = await apiLogin(request, email)
  const b = await apiBook(request, token, await findFree(request, SAAR, projectDate(info)), 'full_card')

  await login(page, email)
  await page.goto(`/bookings?open=${b.id}`)
  await page.locator(`#booking-${b.id}`).getByRole('button', { name: 'Cancel booking' }).click()
  const sheet = page.getByRole('dialog')
  await expect(sheet).toContainText("You're well within it. Card payments are refunded in full.")
  await sheet.getByRole('button', { name: 'Yes, cancel it' }).click()
  await expect(page.getByText('Cancelled. Slot released, waitlist notified.')).toBeVisible()
  expect((await ledger(request, token, b.id)).map((r) => r.type)).toEqual(['charge', 'refund'])
})

test('AC7b inside the deadline: late warning, no refund; a manager cancel always refunds', async ({
  page,
  request,
}, info) => {
  const i = projectIndex(info)
  const mgr = await apiLogin(request, MANAGER)
  const getClub = async () =>
    (await (await request.get('/api/v1/manager/club', { headers: bearer(mgr) })).json()) as {
      version: number
    }
  const setDeadline = (hours: number, version: number) =>
    request.patch('/api/v1/manager/club', {
      headers: bearer(mgr),
      data: { version, cancellationDeadlineHours: hours },
    })
  const r = await setDeadline(48, (await getClub()).version)
  expect(r.ok(), await r.text()).toBeTruthy()
  try {
    // tomorrow is always inside a 48 h deadline
    const late = pick(
      ['sayed@padelhub.bh', 'sara.m@padelhub.bh', 'mohamed.b@padelhub.bh', 'khalid.a@gmail.com'],
      i,
    )
    const lt = await apiLogin(request, late)
    const b = await apiBook(request, lt, await findFree(request, SAAR, bahrainYmd(1)), 'full_card')
    await login(page, late)
    await page.goto(`/bookings?open=${b.id}`)
    await page.locator(`#booking-${b.id}`).getByRole('button', { name: 'Cancel booking' }).click()
    const sheet = page.getByRole('dialog')
    await expect(sheet).toContainText("It's less than 48 hours to start.")
    await expect(sheet).toContainText("card payments won't be refunded")
    await sheet.getByRole('button', { name: 'Yes, cancel it' }).click()
    await expect(page.getByText(/^Cancelled \(late\)\. Slot released/)).toBeVisible()
    expect((await ledger(request, lt, b.id)).map((x) => x.type)).toEqual(['charge'])

    // the club cancels a booking that is just as late: full refund, never counted as late (BR-51/52)
    const other = pick(
      ['huda.r@padelhub.bh', 'reem.t@padelhub.bh', 'noor@padelhub.bh', 'omar.s@padelhub.bh'],
      i,
    )
    const ot = await apiLogin(request, other)
    const b2 = await apiBook(request, ot, await findFree(request, SAAR, bahrainYmd(1)), 'full_card')
    const c = await request.post(`/api/v1/bookings/${b2.id}/cancel`, {
      headers: bearer(mgr),
      data: { reason: 'Court lights broken' },
    })
    expect(c.ok(), await c.text()).toBeTruthy()
    const out = (await c.json()) as { late: boolean; refundedFils: number }
    expect([out.late, out.refundedFils]).toEqual([false, b2.priceFils])
  } finally {
    await setDeadline(6, (await getClub()).version)
  }
})

test('AC8 a cancellation alerts every waitlisted player; the first to book wins, the other sees "Slot just taken"', async ({
  browser,
  request,
}, info) => {
  test.setTimeout(120_000) // includes up to one 30 s unread poll before the toast
  const i = projectIndex(info)
  const owner = pick(
    ['omar.s@padelhub.bh', 'reem.t@padelhub.bh', 'huda.r@padelhub.bh', 'sayed@padelhub.bh'],
    i,
  )
  const w1 = pick(['sara.m@padelhub.bh', 'sayed@padelhub.bh', 'reem.t@padelhub.bh', 'huda.r@padelhub.bh'], i)
  const w2 = pick(
    ['mohamed.b@padelhub.bh', 'khalid.a@gmail.com', 'omar.s@padelhub.bh', 'noor@padelhub.bh'],
    i,
  )
  const cell = await findFree(request, SAAR, projectDate(info), { skip: 1 })
  const ot = await apiLogin(request, owner)
  const b = await apiBook(request, ot, cell)
  const club = (await (await request.get(`/api/v1/clubs/${SAAR}`)).json()) as { id: string }

  const contexts = [await browser.newContext(), await browser.newContext()]
  const p1 = await contexts[0]!.newPage()
  const p2 = await contexts[1]!.newPage()
  for (const [p, email] of [
    [p1, w1],
    [p2, w2],
  ] as const) {
    const t = await apiLogin(request, email)
    const j = await request.post('/api/v1/waitlist', {
      headers: bearer(t),
      data: { clubId: club.id, courtId: cell.courtId, slotStart: cell.slotStart },
    })
    expect(j.status(), await j.text()).toBe(201)
    // the first unread poll sets the baseline (old news is not toasted), so it must land before the cancel
    const firstPoll = p.waitForResponse((r) => r.url().includes('/notifications/unread-count'))
    await login(p, email)
    await firstPoll
  }
  const c = await request.post(`/api/v1/bookings/${b.id}/cancel`, { headers: bearer(ot), data: {} })
  expect(((await c.json()) as { waitlistNotified: number }).waitlistNotified).toBeGreaterThanOrEqual(2)

  // player 1 is online and gets the toast from polling; player 2 finds it in Alerts
  const toast = p1.getByText('A court just freed up!')
  await expect(toast).toBeVisible({ timeout: 40_000 })
  await p2.goto('/alerts')
  const alert = p2
    .getByRole('listitem')
    .filter({ hasText: 'A court just freed up!' })
    .filter({ hasText: `Court ${cell.courtNumber}` })
    .first()
  await expect(alert).toBeVisible()

  await p1.getByRole('button', { name: 'Book now' }).click()
  await alert.getByRole('button', { name: 'Book it now' }).click()
  for (const p of [p1, p2]) {
    await expect(p.getByRole('heading', { name: "Who's playing?" })).toBeVisible()
    // the 3D page transition must not leave the page wider than the screen (it used to on phones)
    await expect
      .poll(() =>
        p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
      )
      .toBe(0)
    await p.getByRole('radio', { name: /Pay at the club/ }).click()
  }
  await p1.getByRole('button', { name: /^Confirm booking/ }).click()
  await expect(p1).toHaveURL(/\/confirmed$/)
  await p2.getByRole('button', { name: /^Confirm booking/ }).click()
  const sheet = p2.getByRole('dialog', { name: 'This slot was just taken.' })
  await expect(sheet).toBeVisible()
  await expect(sheet).toContainText(`Court ${cell.courtNumber} at ${hhmm(cell.slotStart)}`)
  await Promise.all(contexts.map((x) => x.close()))
})
