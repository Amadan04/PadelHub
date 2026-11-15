import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { bookUrl, findFree, hhmm, login, PLAYERS, projectDate } from './helpers'

// Acceptance 3–6 (spec/07): club page sync, the booking race, the exact split, card payments.

const SAAR = 'saar-padel-club'

async function axeClean(page: Page) {
  const r = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  const bad = r.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')
  expect(bad.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([])
}

test('AC3 picking a time updates tiles, chips, grid and 3D picker; Continue waits for a free court', async ({
  page,
  request,
}, info) => {
  const date = projectDate(info)
  const free = await findFree(request, SAAR, date)
  const t = hhmm(free.slotStart)
  await page.goto(`/clubs/${SAAR}?date=${date}`)
  const cont = page.getByRole('button', { name: 'Continue' })
  await expect(cont).toBeDisabled()

  await page
    .getByRole('radiogroup', { name: 'Time' })
    .getByRole('radio', { name: new RegExp(`^${t}`) })
    .click()
  await expect(page).toHaveURL(/slot=/)
  await expect(page.getByText('Now tap a free court')).toBeVisible()
  await expect(page.getByText(new RegExp(`${t} · \\d of \\d courts free`))).toBeVisible() // picker hint pill
  await expect(cont).toBeDisabled()

  await page
    .getByRole('radiogroup', { name: 'Court' })
    .getByRole('radio', { name: new RegExp(`Court ${free.courtNumber}$`) })
    .click()
  await expect(page).toHaveURL(new RegExp(`court=${free.courtNumber}`))
  await expect(
    page.getByRole('radiogroup', { name: 'Court' }).getByRole('radio', { checked: true }),
  ).toContainText(`Court ${free.courtNumber}`)
  await expect(page.getByRole('gridcell', { selected: true })).toHaveCount(1)
  await expect(page.getByText(`Court ${free.courtNumber} selected.`, { exact: false })).toBeAttached() // 3D summary
  await expect(cont).toBeEnabled()
  await axeClean(page)

  // guests are sent to log in, with the checkout as the return path
  await cont.click()
  await expect(page).toHaveURL(/\/login\?next=%2Fclubs%2Fsaar-padel-club%2Fbook/)
})

test('AC4 two players race for one court: one confirms, the other gets "Slot just taken" with a working alternative', async ({
  browser,
  request,
}, info) => {
  const free = await findFree(request, SAAR, projectDate(info))
  const [ca, cb] = [await browser.newContext(), await browser.newContext()]
  const [a, b] = [await ca.newPage(), await cb.newPage()]
  await login(a, PLAYERS.ali)
  await login(b, PLAYERS.fatima)
  for (const p of [a, b]) {
    await p.goto(bookUrl(SAAR, free))
    await p.getByRole('radio', { name: /Pay at the club/ }).click()
  }
  await Promise.all([a, b].map((p) => p.getByRole('button', { name: /^Confirm booking/ }).click()))

  const won = async (p: Page) =>
    p.waitForURL(/\/bookings\/[0-9a-f]+\/confirmed/, { timeout: 15_000 }).then(
      () => true,
      () => false,
    )
  const [wa, wb] = await Promise.all([won(a), won(b)])
  expect([wa, wb].filter(Boolean)).toHaveLength(1)
  const loser = wa ? b : a
  const winner = wa ? a : b
  await expect(winner.getByRole('heading', { name: /Locked in/ })).toBeVisible()

  const sheet = loser.getByRole('dialog', { name: 'This slot was just taken.' })
  await expect(sheet).toBeVisible()
  await expect(sheet).toContainText('Nothing was charged.')
  const take = sheet.getByRole('button', { name: /^Take .* instead$/ })
  await take.click()
  await expect(loser).toHaveURL(/\/clubs\/[a-z-]+\/book\?/)
  await expect(loser.getByRole('heading', { name: "Who's playing?" })).toBeVisible()
  await expect(loser.getByRole('button', { name: /^Confirm/ })).toBeEnabled()
  await Promise.all([ca.close(), cb.close()])
})

test('AC5 BHD 14.000 split three ways is 4.668 / 4.666 / 4.666 with the leftover note', async ({
  page,
  request,
}, info) => {
  const free = await findFree(request, SAAR, projectDate(info), { price: '14.000' })
  await login(page, PLAYERS.yousif)
  await page.goto(bookUrl(SAAR, free))
  const chips = page.getByRole('group', { name: 'Recent players' }).getByRole('button')
  await chips.nth(0).click()
  await chips.nth(1).click()
  const split = page.getByRole('list').filter({ hasText: 'You (booker)' })
  await expect(split.getByText(/^BHD /)).toHaveText(['BHD 4.668', 'BHD 4.666', 'BHD 4.666'])
  await expect(
    page.getByText('2 leftover fils go to you, so the shares add up to exactly BHD 14.000.'),
  ).toBeVisible()
  await expect(page.getByRole('button', { name: 'Confirm & pay BHD 4.668' })).toBeVisible()
  await axeClean(page)
})

test('AC6 card: invalid Luhn is caught before submit, 4000…0002 is declined, 4242 books', async ({
  page,
  request,
}, info) => {
  const free = await findFree(request, SAAR, projectDate(info))
  await login(page, PLAYERS.maryam)
  await page.goto(bookUrl(SAAR, free))
  await page.getByRole('button', { name: /^Confirm & pay/ }).click()
  const sheet = page.getByRole('dialog')
  const tokens: string[] = []
  page.on('request', (r) => r.url().endsWith('/payments/tokens') && tokens.push(r.url()))

  await sheet.getByLabel('Card number').fill('4242 4242 4242 4241')
  await sheet.getByLabel(/Expiry/).fill('12/30')
  await sheet.getByLabel('CVC').fill('123')
  await sheet.getByLabel('Name on card').fill('Maryam Nasser')
  await sheet.getByRole('button', { name: /^Pay BHD/ }).click()
  await expect(sheet.getByText('Check the card number.')).toBeVisible()
  expect(tokens).toHaveLength(0)

  await sheet.getByLabel('Card number').fill('4000 0000 0000 0002')
  await sheet.getByRole('button', { name: /^Pay BHD/ }).click()
  await expect(sheet.getByRole('alert')).toHaveText('Your card was declined. Try another card.')
  // Firefox's content process crashes once axe has run on this page with the card sheet open (any single rule,
  // docs/challenges.md). The flow passes there; the book page is axe-checked on Firefox by the route sweep in
  // ac12-keyboard-a11y.spec.ts, and this state on Chromium and WebKit.
  if (info.project.name !== 'firefox-desktop') await axeClean(page)

  await sheet.getByLabel('Card number').fill('4242 4242 4242 4242')
  await sheet.getByRole('button', { name: /^Pay BHD/ }).click()
  await expect(page).toHaveURL(/\/bookings\/[0-9a-f]+\/confirmed/)
  await expect(page.getByText(/^Paid BHD [\d.]+ by card$/)).toBeVisible()
})
