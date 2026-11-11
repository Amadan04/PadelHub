import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { AuthProvider } from '@/auth/AuthProvider'
import { ToastProvider } from '@/components/ui/Toast'
import type { SearchOut } from '@/features/clubs/api'
import Play from './Play'

const result: SearchOut = {
  summary: { clubs: 2, freeCourts: 2, time: '20:30', date: '2026-11-12' },
  items: [
    {
      id: 'c1',
      slug: 'saar-padel-club',
      name: 'Saar Padel Club',
      area: 'Saar',
      governorate: 'Northern',
      type: 'Indoor',
      rating: 4.8,
      reviewCount: 10,
      fromPrice: '12.000',
      photo: null,
      matchedSlot: {
        start: '2026-11-12T17:30:00Z',
        end: '2026-11-12T19:00:00Z',
        freeCourts: 2,
        hot: true,
        price: '14.000',
      },
      nearest: null,
      quickTimes: ['2026-11-12T16:00:00Z', '2026-11-12T17:30:00Z'],
    },
    {
      id: 'c2',
      slug: 'seef-glass-courts',
      name: 'Seef Glass Courts',
      area: 'Seef',
      governorate: 'Capital',
      type: 'Indoor',
      rating: null,
      reviewCount: 0,
      fromPrice: '11.000',
      photo: null,
      matchedSlot: {
        start: '2026-11-12T17:30:00Z',
        end: '2026-11-12T19:00:00Z',
        freeCourts: 0,
        hot: false,
        price: '13.000',
      },
      nearest: {
        sameClub: '2026-11-12T20:30:00Z',
        otherClub: {
          clubId: 'c3',
          slug: 'riffa-rally-house',
          name: 'Riffa Rally House',
          start: '2026-11-12T17:30:00Z',
        },
      },
      quickTimes: ['2026-11-12T20:30:00Z'],
    },
  ],
}

function setup(path: string, body: SearchOut = result) {
  const calls: string[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string) => {
      calls.push(url)
      if (url.includes('/clubs/glance'))
        return Promise.resolve(
          new Response(JSON.stringify({ date: '2026-11-12', columns: [], selected: '20:30', rows: [] }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        )
      if (url.endsWith('/auth/refresh'))
        return Promise.resolve(
          new Response(JSON.stringify({ error: { code: 'UNAUTHORIZED', message: 'x' } }), { status: 401 }),
        )
      return Promise.resolve(
        new Response(JSON.stringify(body), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      )
    }),
  )
  const router = createMemoryRouter(
    [
      { path: '/play', element: <Play /> },
      { path: '/clubs/:slug', element: <h1>Club page</h1> },
      { path: '/login', element: <h1>Log in page</h1> },
    ],
    { initialEntries: [path] },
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
  return { router, calls }
}

describe('Find a court', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('Next game skips cancelled games', async () => {
    const game = (id: string, status: string, whenLabel: string) => ({
      id,
      status,
      whenLabel,
      club: { name: id === 'x' ? 'Juffair Smash Arena' : 'Saar Padel Club' },
    })
    const json = (b: unknown) =>
      Promise.resolve(
        new Response(JSON.stringify(b), { status: 200, headers: { 'Content-Type': 'application/json' } }),
      )
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string) => {
        if (url.endsWith('/auth/refresh'))
          return json({ user: { name: 'Layla Test', role: 'player' }, accessToken: 't' })
        if (url.includes('/me/usual')) return json(null)
        if (url.includes('/clubs/glance'))
          return json({ date: '2026-11-12', columns: [], selected: '20:30', rows: [] })
        if (url.includes('/bookings?'))
          return json({
            items: [game('x', 'cancelled', 'Mon 9 Nov, 19:00'), game('y', 'confirmed', 'Tue 10 Nov, 20:30')],
            nextCursor: null,
          })
        return json(result)
      }),
    )
    const router = createMemoryRouter([{ path: '/play', element: <Play /> }], { initialEntries: ['/play'] })
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <ToastProvider>
          <AuthProvider>
            <RouterProvider router={router} />
          </AuthProvider>
        </ToastProvider>
      </QueryClientProvider>,
    )
    expect(await screen.findByText('Tue 10 Nov, 20:30 · Saar Padel Club')).toBeInTheDocument()
    expect(screen.queryByText(/Juffair Smash Arena/)).not.toBeInTheDocument()
  })

  it('the empty state fits the filters: nothing open, or filters too narrow', async () => {
    const none: SearchOut = {
      summary: { clubs: 0, freeCourts: 0, time: '06:00', date: '2026-11-12' },
      items: [],
    }
    setup('/play?date=2026-11-12&time=06:00', none)
    expect(
      await screen.findByText('No club is open at 06:00 that day. Try a later time.'),
    ).toBeInTheDocument()
    vi.unstubAllGlobals()
    document.body.innerHTML = ''
    setup('/play?date=2026-11-12&time=20:30&gov=Southern', none)
    expect(await screen.findByText(/No clubs match that/)).toBeInTheDocument()
  })

  it('reads filters from the URL, renders results and writes filter changes back', async () => {
    const user = userEvent.setup()
    const { router, calls } = setup('/play?date=2026-11-12&time=20:30&gov=Northern')
    expect(
      await screen.findByRole('heading', { name: '2 clubs · 2 courts free at 20:30' }),
    ).toBeInTheDocument()
    expect(calls.some((u) => u.includes('/clubs?date=2026-11-12&time=20%3A30&gov=Northern'))).toBe(true)
    expect(screen.getByRole('button', { name: 'Northern' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText('2 courts free at 20:30')).toBeInTheDocument()
    expect(screen.getByText('Hot')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Outdoor' }))
    expect(router.state.location.search).toContain('type=Outdoor')
    await user.click(screen.getByRole('button', { name: 'All' }))
    expect(router.state.location.search).not.toContain('gov=')
  })

  it('a full club shows the nearest times and opens the waitlist sheet', async () => {
    const user = userEvent.setup()
    setup('/play?date=2026-11-12&time=20:30')
    const card = (await screen.findByRole('heading', { name: 'Seef Glass Courts' })).closest('article')!
    expect(within(card).getByText('Full at 20:30')).toBeInTheDocument()
    expect(within(card).getByText('Nearest: 23:30 here · or 20:30 at Riffa Rally House')).toBeInTheDocument()
    await user.click(within(card).getByRole('button', { name: 'Join waitlist' }))
    expect(await screen.findByRole('dialog', { name: 'Every court is full at 20:30' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Log in to join the waitlist' }))
    expect(await screen.findByRole('heading', { name: 'Log in page' })).toBeInTheDocument()
  })

  it('quick time chips open the club page with that slot', async () => {
    const user = userEvent.setup()
    const { router } = setup('/play?date=2026-11-12&time=20:30')
    await user.click(await screen.findByRole('button', { name: '19:00 at Saar Padel Club' }))
    expect(router.state.location.pathname).toBe('/clubs/saar-padel-club')
    expect(router.state.location.search).toContain('slot=2026-11-12T16%3A00%3A00Z')
  })
})
