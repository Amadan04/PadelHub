import { expect, test, type APIRequestContext } from '@playwright/test'
import { apiLogin, bahrainYmd, bearer, login, PASSWORD } from './helpers'

// Acceptance 11 (spec/07): admin approval makes a pending club searchable; rejection notifies with the reason;
// resubmission returns it to pending. Each run registers its own club, so the seeded pending clubs stay as they are.

const ADMIN = 'ziyad@padelhub.bh'

async function registerClub(request: APIRequestContext) {
  const n = `${Date.now()}`.slice(-7)
  const name = `E2E Court House ${n}`
  const email = `e2e.mgr.${n}@example.com`
  const r = await request.post('/api/v1/auth/register', {
    data: {
      role: 'club_manager',
      name: 'Eman Test',
      username: `e2emgr${n}`,
      email,
      phone: `+9733${n}`,
      password: PASSWORD,
      club: {
        name,
        governorate: 'Southern',
        area: 'Awali',
        address: 'Road 1, Awali',
        contactPhone: `+9731${n}`,
        crNumber: `E2E-${n}`,
      },
    },
  })
  expect(r.status(), await r.text()).toBe(201)
  const token = ((await r.json()) as { accessToken: string }).accessToken
  // set up a court while pending (BR-91) so the club can show up in search once approved
  const c = await request.post('/api/v1/manager/courts', {
    headers: bearer(token),
    data: { name: 'Court 1', type: 'indoor', surface: 'Panoramic glass' },
  })
  expect(c.status(), await c.text()).toBe(201)
  return { name, email, token }
}

test('AC11 reject with reason, resubmit, approve: the club becomes searchable', async ({
  browser,
  request,
}) => {
  test.setTimeout(120_000)
  const club = await registerClub(request)
  const tomorrow = bahrainYmd(1)
  const search = `/play?date=${tomorrow}&time=20:00&q=${encodeURIComponent(club.name)}`

  const adminCtx = await browser.newContext()
  const admin = await adminCtx.newPage()
  await login(admin, ADMIN, /\/admin/)
  await admin.goto('/admin/clubs')
  const card = admin.getByRole('article', { name: club.name })
  await expect(card.getByText('Pending approval')).toBeVisible()

  // reject with a reason
  await card.getByRole('button', { name: 'Reject' }).click()
  const sheet = admin.getByRole('dialog', { name: `Reject ${club.name}?` })
  await sheet.getByRole('radio', { name: 'Address or location unclear' }).click()
  await sheet.getByLabel('Note (optional)').fill('Add the building number.')
  await sheet.getByRole('button', { name: 'Reject with reason' }).click()
  await expect(admin.getByText(`${club.name} was sent back.`, { exact: false })).toBeVisible()

  // the manager is told why, fixes and resubmits
  const mgrCtx = await browser.newContext()
  const mgr = await mgrCtx.newPage()
  await login(mgr, club.email, /\/manager/)
  await expect(
    mgr
      .getByText('Changes needed: Address or location unclear. Add the building number.', { exact: false })
      .first(),
  ).toBeVisible()
  const notes = (await (
    await request.get('/api/v1/notifications', { headers: bearer(club.token) })
  ).json()) as { items: Array<{ type: string; body: string }> }
  expect(notes.items.find((x) => x.type === 'club_rejected')?.body).toContain('Address or location unclear')
  await mgr.getByRole('button', { name: 'Fix and resubmit' }).click()
  await expect(mgr).toHaveURL(/\/manager\/club\/profile/)
  const profile = mgr.getByRole('form', { name: 'Profile' })
  await profile.getByLabel('Address').fill('Building 12, Road 1, Awali')
  await profile.getByRole('button', { name: 'Save' }).click()
  await expect(mgr.getByText('Saved.')).toBeVisible()
  await mgr.getByRole('button', { name: 'Resubmit for review' }).click()
  await expect(mgr.getByText('Your club is waiting for approval.', { exact: false })).toBeVisible()

  // not public while pending
  const guestCtx = await browser.newContext()
  const guest = await guestCtx.newPage()
  await guest.goto(search)
  await expect(guest.getByRole('heading', { name: /clubs? · \d+ courts? free/ })).toBeVisible()
  await expect(guest.getByRole('heading', { name: club.name })).toHaveCount(0)

  // approve: back in the pending list, then live
  await admin.reload()
  const again = admin.getByRole('article', { name: club.name })
  await again.getByRole('button', { name: 'Approve' }).click()
  await expect(admin.getByText(`${club.name} is live. Eman Test has been notified.`)).toBeVisible()

  await guest.goto(search)
  await expect(guest.getByRole('heading', { name: club.name })).toBeVisible()
  const mt = await apiLogin(request, club.email)
  const me = (await (await request.get('/api/v1/manager/club', { headers: bearer(mt) })).json()) as {
    status: string
  }
  expect(me.status).toBe('approved')
  await Promise.all([adminCtx.close(), mgrCtx.close(), guestCtx.close()])
})
