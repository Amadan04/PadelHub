import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider, useLocation } from 'react-router-dom'
import { AuthProvider } from '@/auth/AuthProvider'
import { ToastProvider } from '@/components/ui/Toast'
import type { SearchOut } from '@/features/clubs/api'
import { shortClubName, type Glance, type Usual } from '@/features/play/api'
import Play from './Play'

// Play tab modules (Play tab design update, P-29): free-now carousel, Your usual, at-a-glance heatmap

const club = (id: string, name: string, free: number) => ({
  id,
  slug: id,
  name,
  area: 'Saar',
  governorate: 'Northern',
  type: 'Indoor',
  rating: 4.5,
  reviewCount: 3,
  fromPrice: '12.000',
  photo: null,
  matchedSlot: {
    start: '2026-11-12T16:00:00Z',
    end: '2026-11-12T17:30:00Z',
    freeCourts: free,
    hot: false,
    price: '12.000',
  },
  nearest: null,
  quickTimes: [],
})

const search: SearchOut = {
  summary: { clubs: 3, freeCourts: 4, time: '19:00', date: '2026-11-12' },
  items: [
    club('a', 'Alpha Padel Club', 1),
    club('b', 'Bravo Smash Arena', 3),
    club('c', 'Charlie Courts', 0),
  ],
}

const glance: Glance = {
  date: '2026-11-12',
  columns: ['16:00', '17:30', '19:00', '20:30', '22:00', '23:30'],
  selected: '19:00',
  rows: [
    {
      clubId: 'a',
      slug: 'a',
      name: 'Alpha Padel Club',
      cells: [
        { start: '2026-11-12T13:00:00Z', free: 0 },
        { start: '2026-11-12T14:30:00Z', free: 2 },
        { start: '2026-11-12T16:00:00Z', free: 4 },
        { start: null, free: null },
        { start: '2026-11-12T19:00:00Z', free: 1 },
        { start: '2026-11-12T20:30:00Z', free: 1 },
      ],
    },
  ],
}

const usual: Usual = {
  club: { id: 'b', slug: 'bravo', name: 'Bravo Smash Arena' },
  weekday: 'Tue',
  time: '19:00',
  crew: [
    { userId: 'u1', name: 'Ali Hasan', initials: 'AH' },
    { userId: 'u2', name: 'Maryam Nasser', initials: 'MN' },
  ],
  games: 4,
  next: { date: '2026-11-17', slotStart: '2026-11-17T16:00:00Z', label: 'Tue 17 Nov', courtNumber: 2 },
}

function BookProbe() {
  const loc = useLocation()
  const invite = (loc.state as { invite?: { name: string }[] } | null)?.invite ?? []
  return (
    <h1>
      Book {loc.search} invite {invite.map((i) => i.name).join(',')}
    </h1>
  )
}

function setup(u: Usual | null | Promise<Usual | null>, found: SearchOut = search) {
  const json = (b: unknown) =>
    Promise.resolve(
      new Response(JSON.stringify(b), { status: 200, headers: { 'Content-Type': 'application/json' } }),
    )
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string) => {
      if (url.endsWith('/auth/refresh'))
        return json({
          user: { name: 'Hussain Humood', role: 'player', emailVerified: true },
          accessToken: 't',
        })
      if (url.includes('/me/usual')) return Promise.resolve(u).then(json)
      if (url.includes('/clubs/glance')) return json(glance)
      if (url.includes('/bookings?')) return json({ items: [], nextCursor: null })
      return json(found)
    }),
  )
  const router = createMemoryRouter(
    [
      { path: '/play', element: <Play /> },
      { path: '/clubs/:slug', element: <h1>Club page</h1> },
      { path: '/clubs/:slug/book', element: <BookProbe /> },
    ],
    { initialEntries: ['/play?date=2026-11-12&time=19:00'] },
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
  return router
}

describe('Play tab modules', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('free-now lists clubs with a free court, most free first, and opens the club at that time', async () => {
    const router = setup(null)
    const list = await screen.findByRole('list')
    // no aria-label: the name is the visible text, so it contains what sighted users see (WCAG 2.5.3)
    const cards = Array.from(list.querySelectorAll('button')).map((b) => b.textContent)
    expect(cards).toHaveLength(2)
    expect(cards[0]).toMatch(/^3 freeBravo Smash Arena/)
    expect(cards[1]).toMatch(/^1 freeAlpha Padel Club/)
    await userEvent.click(screen.getByRole('button', { name: /^3 free ?Bravo Smash Arena/ }))
    expect(router.state.location.pathname).toBe('/clubs/b')
    expect(router.state.location.search).toContain('slot=2026-11-12T16%3A00%3A00Z')
  })

  it('free-now keeps its space with a "No court free" card when nothing is free (no layout shift)', async () => {
    setup(null, { summary: { clubs: 0, freeCourts: 0, time: '19:00', date: '2026-11-12' }, items: [] })
    const empty = await screen.findByTestId('free-now-empty')
    expect(empty).toHaveTextContent('No court free')
    expect(screen.getByRole('heading', { name: /Free at 19:00/ })).toBeInTheDocument()
    expect(screen.queryByTestId('free-now-loading')).not.toBeInTheDocument()
  })

  it('draws the page only once the player modules are known, so the band never grows after first paint', async () => {
    let answer: (u: Usual | null) => void = () => {}
    setup(new Promise<Usual | null>((r) => (answer = r)))
    // signed in, but "Your usual" hasn't answered yet: nothing is drawn that it could push down
    await new Promise((r) => setTimeout(r, 50))
    expect(screen.queryByRole('heading', { name: 'Find a court' })).not.toBeInTheDocument()
    answer(usual)
    expect(await screen.findByRole('heading', { name: 'Find a court' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Bravo Smash Arena · Tue 19:00' })).toBeInTheDocument()
  })

  it('Your usual is hidden without a pattern', async () => {
    setup(null)
    await screen.findByRole('list')
    expect(screen.queryByText('Your usual')).not.toBeInTheDocument()
  })

  it('Your usual books the next date with the crew invited', async () => {
    const router = setup(usual)
    expect(await screen.findByRole('heading', { name: 'Bravo Smash Arena · Tue 19:00' })).toBeInTheDocument()
    expect(screen.getByText('with Ali & Maryam · 4 games together')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Book Tue 17 Nov' }))
    expect(router.state.location.pathname).toBe('/clubs/bravo/book')
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent(
      'Book ?date=2026-11-17&slot=2026-11-17T16%3A00%3A00Z&court=2 invite Ali Hasan,Maryam Nasser',
    )
  })

  it('the heatmap shows free courts per time and a tap picks that time and opens the club', async () => {
    const router = setup(null)
    expect(await screen.findByRole('button', { name: 'Alpha Padel Club at 16:00: full' })).toHaveTextContent(
      'Full',
    )
    expect(
      screen.getByRole('button', { name: 'Alpha Padel Club at 19:00: 4 courts free' }),
    ).toHaveTextContent('4')
    expect(screen.getByText('Alpha Padel Club at 20:30: not bookable')).toHaveClass('sr-only')
    expect(screen.getByRole('columnheader', { name: '19:00' })).toHaveAttribute('aria-current', 'time')
    expect(screen.getByRole('button', { name: 'Alpha' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Alpha Padel Club at 17:30: 2 courts free' }))
    expect(router.state.location.pathname).toBe('/clubs/a')
    expect(router.state.location.search).toContain('slot=2026-11-12T14%3A30%3A00Z')
  })

  it('short club names drop the suffixes', () => {
    expect(shortClubName('Saar Padel Club')).toBe('Saar')
    expect(shortClubName('Juffair Smash Arena')).toBe('Juffair')
    expect(shortClubName('Riffa Rally House')).toBe('Riffa Rally')
    expect(shortClubName('Club')).toBe('Club')
    expect(shortClubName('The Padel Warehouse')).toBe('Warehouse')
    expect(shortClubName('Padel Kingdom Bahrain')).toBe('Kingdom')
    expect(shortClubName('The Padel Club')).toBe('The Padel Club')
    expect(shortClubName('House of Padel')).toBe('House of Padel')
    expect(shortClubName('Padel B In')).toBe('Padel B In')
    expect(shortClubName("Let's Padel")).toBe("Let's")
  })
})
