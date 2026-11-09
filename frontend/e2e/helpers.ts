import { expect, type APIRequestContext, type Page, type TestInfo } from '@playwright/test'

/** Seeded demo password (spec/00 P-05); override for a differently seeded API. */
export const PASSWORD = process.env.E2E_PASSWORD ?? 'PadelHub2026'

export const PLAYERS = {
  hussain: 'hussain@padelhub.bh',
  ali: 'ali@padelhub.bh',
  fatima: 'fatima@padelhub.bh',
  yousif: 'yousif@padelhub.bh',
  maryam: 'maryam@padelhub.bh',
  noor: 'noor@padelhub.bh',
} as const

/**
 * Each project books on its own day so the daily limit (BR-31, 2 per player per day) and earlier runs of other
 * projects never collide. Days 2–5 ahead stay inside every seeded club's horizon and are never "past".
 */
const DAY_OFFSET: Record<string, number> = {
  'chromium-desktop': 2,
  'chromium-mobile': 3,
  'firefox-desktop': 4,
  'webkit-mobile': 5,
}

export function bahrainYmd(offsetDays = 0): string {
  const d = new Date(Date.now() + 3 * 3600_000 + offsetDays * 86_400_000)
  return d.toISOString().slice(0, 10)
}

export function projectDate(info: TestInfo): string {
  return bahrainYmd(DAY_OFFSET[info.project.name] ?? 2)
}

export async function login(page: Page, email: string, landing: RegExp = /\/play/) {
  await page.goto('/login')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD)
  await page.getByRole('button', { name: /^Log in$/ }).click()
  await expect(page).toHaveURL(landing)
}

interface Cell {
  status: string
  price: string
}
interface Availability {
  courts: Array<{ id: string; number: number }>
  slots: Array<{ start: string; status: string; price: string }>
  cells: Cell[][]
}

export interface FreeCell {
  date: string
  slotStart: string
  courtNumber: number
  courtId: string
  price: string
}

/** First free (court, slot) at a club on a date, optionally at a given price ("14.000"). */
export async function findFree(
  request: APIRequestContext,
  slug: string,
  date: string,
  opts: { price?: string; skip?: number } = {},
): Promise<FreeCell> {
  const res = await request.get(`/api/v1/clubs/${slug}/availability?date=${date}`)
  expect(res.ok()).toBeTruthy()
  const a = (await res.json()) as Availability
  const found: FreeCell[] = []
  a.slots.forEach((s, j) => {
    if (s.status !== 'open') return
    a.courts.forEach((c, i) => {
      const cell = a.cells[i]?.[j]
      if (cell?.status === 'free' && (!opts.price || cell.price === opts.price))
        found.push({ date, slotStart: s.start, courtNumber: c.number, courtId: c.id, price: cell.price })
    })
  })
  const hit = found[opts.skip ?? 0]
  if (!hit) throw new Error(`no free cell at ${slug} on ${date}${opts.price ? ` for ${opts.price}` : ''}`)
  return hit
}

export function bookUrl(slug: string, c: FreeCell): string {
  return `/clubs/${slug}/book?date=${c.date}&slot=${encodeURIComponent(c.slotStart)}&court=${c.courtNumber}`
}

/** A bearer token through the API (rate limits are off for E2E). */
export async function apiLogin(request: APIRequestContext, email: string): Promise<string> {
  const r = await request.post('/api/v1/auth/login', { data: { identifier: email, password: PASSWORD } })
  expect(r.ok(), await r.text()).toBeTruthy()
  return ((await r.json()) as { accessToken: string }).accessToken
}

export function bearer(token: string) {
  return { Authorization: `Bearer ${token}` }
}

/** Book through the API (setup for flows that start after a booking exists). */
export async function apiBook(
  request: APIRequestContext,
  token: string,
  cell: FreeCell,
  payMode: 'at_club' | 'full_card' = 'at_club',
): Promise<{ id: string; code: string; priceFils: number }> {
  let cardToken: string | undefined
  if (payMode === 'full_card') {
    const t = await request.post('/api/v1/payments/tokens', {
      headers: bearer(token),
      data: { number: '4242424242424242', expMonth: 12, expYear: 2030, cvc: '123', name: 'E2E Player' },
    })
    cardToken = ((await t.json()) as { token: string }).token
  }
  const r = await request.post('/api/v1/bookings', {
    headers: {
      ...bearer(token),
      'Idempotency-Key': `e2e-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    },
    data: {
      courtId: cell.courtId,
      slotStart: cell.slotStart,
      payMode,
      invitees: [],
      ...(cardToken ? { cardToken } : {}),
    },
  })
  expect(r.status(), await r.text()).toBe(201)
  return (await r.json()) as { id: string; code: string; priceFils: number }
}

export async function ledger(request: APIRequestContext, token: string, bookingId: string) {
  const r = await request.get(`/api/v1/bookings/${bookingId}/payments`, { headers: bearer(token) })
  return (await r.json()) as Array<{ type: string; amount: string }>
}

export function projectIndex(info: TestInfo): number {
  return Math.max(0, Object.keys(DAY_OFFSET).indexOf(info.project.name))
}

/** "22:00" in Bahrain for a UTC ISO time */
export function hhmm(iso: string): string {
  return new Date(Date.parse(iso) + 3 * 3600_000).toISOString().slice(11, 16)
}
