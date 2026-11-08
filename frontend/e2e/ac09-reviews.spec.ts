import { expect, test } from '@playwright/test'
import { apiLogin, bearer, login, projectIndex } from './helpers'

// Acceptance 9 (spec/07): reviews only for completed games, once per player; the club rating moves at once.

interface Past {
  id: string
  status: string
  reviewable: boolean
  club: { slug: string; name: string }
}

test('AC9 a completed game is reviewed once and the club rating updates immediately', async ({
  page,
  request,
}, info) => {
  const email = ['hussain@padelhub.bh', 'noor@padelhub.bh', 'maryam@padelhub.bh', 'omar.s@padelhub.bh'][
    projectIndex(info)
  ]!
  const token = await apiLogin(request, email)
  const past = (await (
    await request.get('/api/v1/bookings?scope=past&limit=100', { headers: bearer(token) })
  ).json()) as {
    items: Past[]
  }
  const game = past.items.find((b) => b.reviewable)
  expect(game, 'a reviewable seeded game').toBeTruthy()
  const upcoming = (await (
    await request.get('/api/v1/bookings?scope=upcoming', { headers: bearer(token) })
  ).json()) as {
    items: Past[]
  }

  await login(page, email)
  // not completed: no review
  const future = upcoming.items.find((b) => b.status === 'confirmed')
  if (future) {
    await page.goto(`/bookings/${future.id}/review`)
    await expect(page.getByText('You can review once the game is completed.')).toBeVisible()
  }

  await page.goto('/bookings?tab=past')
  await expect(page.getByRole('button', { name: 'Rate your game' }).first()).toBeVisible()
  await page.goto(`/bookings/${game!.id}/review`)
  await expect(page.getByRole('heading', { name: `How was ${game!.club.name}?` })).toBeVisible()
  await expect(page.getByText('Pick a star rating')).toBeVisible()
  await page.getByRole('radio', { name: /^4 stars/ }).click()
  await page.getByRole('textbox').fill('E2E: good courts, friendly desk.')
  await page.getByRole('button', { name: 'Post review' }).click()
  await expect(page.getByRole('heading', { name: 'Review posted.' })).toBeVisible()
  const shown = await page.getByText(/is now rated/).textContent()

  // the public club page already shows the new average
  const club = (await (await request.get(`/api/v1/clubs/${game!.club.slug}`)).json()) as { rating: number }
  expect(shown).toContain(String(club.rating).replace(/0$/, ''))

  // once per player
  const again = await request.post(`/api/v1/bookings/${game!.id}/review`, {
    headers: bearer(token),
    data: { rating: 5 },
  })
  expect(again.status()).toBe(409)
  await page.goto(`/bookings/${game!.id}/review`)
  await expect(page.getByRole('radio', { name: /^4 stars/ })).toBeChecked()
  await expect(page.getByRole('button', { name: 'Save review' })).toBeVisible()
})
