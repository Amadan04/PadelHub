import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { AuthProvider } from '@/auth/AuthProvider'
import { ToastProvider } from '@/components/ui/Toast'
import { ReportReviewSheet } from '@/features/clubs/ReportReviewSheet'
import ReviewPage from './ReviewPage'

const base = {
  eligible: true,
  reason: null,
  review: null,
  club: { name: 'Amwaj Beach Padel', slug: 'amwaj', rating: 4.8, count: 20 },
  booking: { id: 'b1', courtNumber: 1, dayLabel: 'Thu 29 Oct', timeLabel: '17:30–19:00' },
}

function setup(status: unknown, ui: React.ReactNode = <ReviewPage />) {
  const calls: Array<{ url: string; method: string; body: unknown }> = []
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string, init?: RequestInit) => {
      const method = init?.method ?? 'GET'
      calls.push({ url, method, body: init?.body ? JSON.parse(String(init.body)) : null })
      const json = (b: unknown, s = 200) =>
        Promise.resolve(
          new Response(JSON.stringify(b), { status: s, headers: { 'Content-Type': 'application/json' } }),
        )
      if (url.endsWith('/auth/refresh'))
        return json({ user: { name: 'Hussain', role: 'player' }, accessToken: 't' })
      if (url.endsWith('/report')) return Promise.resolve(new Response(null, { status: 204 }))
      if (method === 'POST' || method === 'PATCH')
        return json(
          {
            review: { id: 'r1', rating: 5, comment: '' },
            club: { name: 'Amwaj Beach Padel', rating: 4.81, count: 21 },
          },
          201,
        )
      if (method === 'DELETE') return json({ club: { name: 'Amwaj Beach Padel', rating: 4.8, count: 20 } })
      return json(status)
    }),
  )
  const router = createMemoryRouter(
    [
      { path: '/bookings/:id/review', element: ui },
      { path: '/bookings', element: <h1>My bookings page</h1> },
      { path: '/play', element: <h1>Play</h1> },
    ],
    { initialEntries: ['/bookings/b1/review'] },
  )
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ToastProvider>
        <AuthProvider>
          <RouterProvider router={router} />
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>,
  )
  return { calls, router }
}

describe('Review', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('stars are required; posting shows the new club rating', async () => {
    const user = userEvent.setup()
    const { calls } = setup(base)
    expect(await screen.findByRole('heading', { name: 'How was Amwaj Beach Padel?' })).toBeInTheDocument()
    expect(screen.getByText('Thu 29 Oct · Court 1')).toBeInTheDocument()
    expect(screen.getByText('Pick a star rating')).toBeInTheDocument()
    await user.click(screen.getByRole('radio', { name: '5 stars: Loved it' }))
    expect(screen.getByText('Loved it')).toBeInTheDocument()
    await user.type(screen.getByRole('textbox'), 'Great glass')
    expect(screen.getByText('11 / 500')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Post review' }))
    expect(await screen.findByRole('heading', { name: 'Review posted.' })).toBeInTheDocument()
    expect(screen.getByText('Amwaj Beach Padel is now rated 4.81.')).toBeInTheDocument()
    expect(calls.find((c) => c.method === 'POST' && c.url.endsWith('/bookings/b1/review'))?.body).toEqual({
      rating: 5,
      comment: 'Great glass',
    })
  })

  it('editing prefills and can delete', async () => {
    const user = userEvent.setup()
    const { calls, router } = setup({
      ...base,
      eligible: false,
      reason: 'already_reviewed',
      review: { id: 'r1', rating: 3, comment: 'Okay' },
    })
    expect(await screen.findByRole('radio', { name: '3 stars: Good game' })).toBeChecked()
    expect(screen.getByRole('textbox')).toHaveValue('Okay')
    await user.click(screen.getByRole('button', { name: 'Delete review' }))
    const sheet = await screen.findByRole('dialog', { name: 'Delete your review?' })
    await user.click(within(sheet).getByRole('button', { name: 'Delete review' }))
    await screen.findByRole('heading', { name: 'My bookings page' })
    expect(router.state.location.search).toBe('?tab=past')
    expect(calls.some((c) => c.method === 'DELETE' && c.url.endsWith('/reviews/r1'))).toBe(true)
  })

  it('explains why a review is not possible', async () => {
    setup({ ...base, eligible: false, reason: 'not_completed' })
    expect(await screen.findByText('You can review once the game is completed.')).toBeInTheDocument()
  })

  it('report needs a reason, and a note for "Something else"', async () => {
    const user = userEvent.setup()
    const { calls } = setup(base, <ReportReviewSheet reviewId="r7" onClose={() => undefined} />)
    const sheet = await screen.findByRole('dialog', { name: 'Report this review' })
    const submit = within(sheet).getByRole('button', { name: 'Report review' })
    expect(submit).toBeDisabled()
    await user.click(within(sheet).getByRole('radio', { name: 'Something else' }))
    expect(submit).toBeDisabled()
    await user.type(within(sheet).getByRole('textbox', { name: 'What happened?' }), 'Fake account')
    await user.click(submit)
    expect(await screen.findByText('Thanks. A PadelHub admin will take a look.')).toBeInTheDocument()
    expect(calls.find((c) => c.url.endsWith('/reviews/r7/report'))?.body).toEqual({
      reason: 'other',
      note: 'Fake account',
    })
  })
})
