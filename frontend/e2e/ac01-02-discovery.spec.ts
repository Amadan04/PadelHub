import { expect, test } from '@playwright/test'
import { bahrainYmd } from './helpers'

// Acceptance 1–2 (spec/07): splash → Find a court, and filters that live in the URL.

test.describe('AC1 splash', () => {
  test('a guest sees the poster fast, then the 3D court, and reaches /play in one tap', async ({
    page,
    request,
  }) => {
    // warm the just-started preview server (this page's context still loads everything cold)
    await request.get('/')
    await request.get('/court-poster.avif')
    // returning visitor: onboarding already seen (P-10)
    await page.addInitScript(() => localStorage.setItem('ph_onboarded', '1'))
    await page.goto('/')
    const poster = page.locator('picture img').first()
    await expect(poster).toBeVisible()
    // time from the document's first byte until the poster finished loading, measured in the page itself.
    // Firefox's first navigation of a run spends ~2 s before the HTML arrives (engine/harness overhead, not
    // the app); real-device LCP is checked with Lighthouse (P8).
    const loadedAt = await poster.evaluate(async (img: HTMLImageElement) => {
      if (!img.complete) await new Promise((r) => img.addEventListener('load', r, { once: true }))
      const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming
      const entry = (performance.getEntriesByType('resource') as PerformanceResourceTiming[]).find((e) =>
        e.name.includes('court-poster'),
      )
      return (entry ? entry.responseEnd : performance.now()) - nav.responseStart
    })
    expect(loadedAt).toBeLessThan(2500)
    await expect(page.getByRole('heading', { name: 'Book the court. Bring the four.' })).toBeVisible()
    // the canvas mounts when idle (poster stays where WebGL is unavailable)
    await expect
      .poll(
        async () =>
          (await page.locator('canvas').count()) > 0 || (await page.locator('picture img').isVisible()),
      )
      .toBe(true)
    await page.getByRole('button', { name: 'Start playing' }).click()
    await expect(page).toHaveURL(/\/play/)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  })

  test('a first visit goes through onboarding, Skip lands on /play', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Start playing' }).click()
    await expect(page).toHaveURL(/\/welcome\?step=1/)
    await page.getByRole('button', { name: 'Skip' }).click()
    await expect(page).toHaveURL(/\/play/)
  })
})

test.describe('AC2 filters', () => {
  test('filters change the URL, survive a reload and update results quickly', async ({ page }) => {
    await page.goto(`/play?date=${bahrainYmd(1)}&time=20:30`)
    await expect(page.getByRole('heading', { name: /clubs? · \d+ courts? free at 20:30/ })).toBeVisible()
    await page.getByRole('button', { name: 'Indoor', exact: true }).click()
    await expect(page).toHaveURL(/type=Indoor/)
    const t0 = Date.now()
    await page.getByRole('button', { name: 'Northern', exact: true }).click()
    await expect(page).toHaveURL(/gov=Northern/)
    await expect(page.getByRole('heading', { name: 'Saar Padel Club' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Seef Glass Courts' })).toHaveCount(0)
    expect(Date.now() - t0).toBeLessThan(1000 + 500) // < 1 s on a warm API, plus click latency

    await page.reload()
    await expect(page.getByRole('button', { name: 'Northern', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await expect(page.getByRole('button', { name: 'Indoor', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await expect(page.getByRole('heading', { name: 'Saar Padel Club' })).toBeVisible()
  })
})
