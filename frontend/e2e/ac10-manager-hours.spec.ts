import { expect, test } from '@playwright/test'
import { apiBook, apiLogin, bahrainYmd, bearer, findFree, login, projectIndex } from './helpers'

// Acceptance 10 (spec/07): the manager sets hours / first slot and sees the slot preview; the club page shows
// the new grid without breaking existing bookings. Riffa Rally House (09:00–00:00, first slot 10:00) is used
// so the other acceptance tests on Saar are unaffected; its hours are restored at the end.

const SLUG = 'riffa-rally-house'
const MANAGER = 'jassim@riffarally.bh'
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

interface Day {
  day: number
  closed: boolean
  open?: string
  close?: string
  firstSlot?: string
}

test('AC10 a manager extends the hours, sees the preview, and players see the new slot', async ({
  page,
  request,
}, info) => {
  const tomorrow = bahrainYmd(1)
  const weekday = new Date(`${tomorrow}T12:00:00Z`).getUTCDay()
  const name = DAYS[weekday]!
  const mgr = await apiLogin(request, MANAGER)
  const getClub = async () =>
    (await (await request.get('/api/v1/manager/club', { headers: bearer(mgr) })).json()) as {
      version: number
      weeklySchedule: Day[]
    }
  const original = (await getClub()).weeklySchedule

  // an existing booking tomorrow evening must survive the change
  const player = ['ali@padelhub.bh', 'fatima@padelhub.bh', 'yousif@padelhub.bh', 'maryam@padelhub.bh'][
    projectIndex(info)
  ]!
  const pt = await apiLogin(request, player)
  const cell = await findFree(request, SLUG, tomorrow)
  const booking = await apiBook(request, pt, cell)

  try {
    await login(page, MANAGER, /\/manager/)
    await page.goto('/manager/club/hours')
    const row = page.getByRole('group', { name, exact: true })
    await expect(row.getByText(/^9 slots: 10:00, 11:30/)).toBeVisible()

    // the preview follows the first slot as it changes
    await row.getByLabel(`${name} first slot`).selectOption('10:30')
    await expect(row.getByText(/^9 slots: 10:30, 12:00, .*, 22:30$/)).toBeVisible()
    await row.getByLabel(`${name} first slot`).selectOption('10:00')

    // close at 01:00 (next day): one more slot at 23:30
    await row.getByLabel(`${name} closes`).fill('01:00')
    await expect(row.getByText('· next day')).toBeVisible()
    await expect(
      row.getByText('10 slots: 10:00, 11:30, 13:00, 14:30, 16:00, 17:30, 19:00, 20:30, 22:00, 23:30'),
    ).toBeVisible()
    await page.getByRole('button', { name: 'Save' }).click()
    await expect(page.getByText('Saved.')).toBeVisible()

    // players: the new slot is on the club page; the existing booking is untouched
    const avail = (await (
      await request.get(`/api/v1/clubs/${SLUG}/availability?date=${tomorrow}`)
    ).json()) as {
      slots: Array<{ start: string }>
    }
    expect(avail.slots.length).toBe(10)
    const b = (await (
      await request.get(`/api/v1/bookings/${booking.id}`, { headers: bearer(pt) })
    ).json()) as {
      status: string
    }
    expect(b.status).toBe('confirmed')
    await page.goto(`/clubs/${SLUG}?date=${tomorrow}`)
    await expect(page.getByRole('radio', { name: /^23:30,/ })).toBeVisible()
  } finally {
    const club = await getClub()
    const r = await request.put('/api/v1/manager/club/schedule', {
      headers: bearer(mgr),
      data: {
        version: club.version,
        weeklySchedule: original.map(({ day, closed, open, close, firstSlot }) =>
          closed ? { day, closed } : { day, closed, open, close, firstSlot },
        ),
        cancelConflicts: false,
      },
    })
    expect(r.ok(), await r.text()).toBeTruthy()
    await request.post(`/api/v1/bookings/${booking.id}/cancel`, { headers: bearer(pt), data: {} })
  }
})
