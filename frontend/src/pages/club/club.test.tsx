import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { AuthProvider } from '@/auth/AuthProvider'
import { ToastProvider } from '@/components/ui/Toast'
import type { Availability, ClubDetail, ReviewPage } from '@/features/clubs/api'
import { AvailabilityGrid } from './AvailabilityGrid'
import ClubPage from './ClubPage'

vi.mock('@/components/three/CourtCanvas', () => ({
  CourtCanvas: ({
    courtStates,
    onCourtPick,
  }: {
    courtStates: string[]
    onCourtPick: (i: number) => void
  }) => (
    <div data-testid="canvas">
      {courtStates.map((s, i) => (
        <button key={i} type="button" onClick={() => onCourtPick(i)}>
          3d court {i + 1} {s}
        </button>
      ))}
    </div>
  ),
}))

const club: ClubDetail = {
  id: 'c1',
  slug: 'saar-padel-club',
  name: 'Saar Padel Club',
  area: 'Saar',
  governorate: 'Northern',
  address: 'x',
  type: 'Indoor',
  amenities: ['Parking', 'Showers'],
  photos: [{ url: 'https://example.com/court.jpg', alt: 'Glass court at night' }],
  hoursLabel: '07:00–01:00',
  peakLabel: 'Peak from 20:30',
  rating: 4.8,
  reviewCount: 4,
  courts: [],
  status: 'approved',
  cancellationDeadlineHours: 24,
  bookingHorizonDays: 14,
  fromPrice: '12.000',
}

const courts = [1, 2].map((n) => ({
  id: `k${n}`,
  number: n,
  name: `Court ${n}`,
  type: 'indoor',
  surface: 'x',
}))
const S1 = '2099-01-01T16:00:00Z'
const S2 = '2099-01-01T17:30:00Z'
function avail(c2s2: 'free' | 'booked'): Availability {
  return {
    clubId: 'c1',
    businessDate: '2099-01-01',
    closed: false,
    specialLabel: null,
    peakLabel: 'Peak from 20:30',
    courts,
    slots: [
      {
        start: S1,
        end: S2,
        label: '19:00',
        price: '12.000',
        freeCourts: 0,
        hot: false,
        waiting: 2,
        status: 'full',
      },
      {
        start: S2,
        end: '2099-01-01T19:00:00Z',
        label: '20:30',
        price: '14.000',
        freeCourts: c2s2 === 'free' ? 2 : 1,
        hot: true,
        waiting: 0,
        status: 'open',
      },
    ],
    cells: [
      [
        { status: 'booked', price: '12.000' },
        { status: 'free', price: '14.000' },
      ],
      [
        { status: 'booked', price: '12.000' },
        { status: c2s2, price: '14.000' },
      ],
    ],
  }
}
const rv = (n: number) => ({
  id: `r${n}`,
  rating: 5,
  comment: n === 1 ? 'Great glass.' : `Review ${n}`,
  authorName: 'Noor H.',
  createdAt: S1,
  mine: false,
})
const reviews: ReviewPage = { avg: 4.8, count: 5, items: [1, 2, 3, 4].map(rv), nextCursor: 'c2' }
const reviews2: ReviewPage = { avg: 4.8, count: 5, items: [rv(5)], nextCursor: null }

function setup(path: string) {
  let a = avail('free')
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string) => {
      const json = (b: unknown, status = 200) =>
        Promise.resolve(
          new Response(JSON.stringify(b), { status, headers: { 'Content-Type': 'application/json' } }),
        )
      if (url.endsWith('/auth/refresh')) return json({ error: { code: 'UNAUTHORIZED', message: 'x' } }, 401)
      if (url.includes('/availability')) return json(a)
      if (url.includes('/reviews')) return json(url.includes('cursor=c2') ? reviews2 : reviews)
      return json(club)
    }),
  )
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const router = createMemoryRouter(
    [
      { path: '/clubs/:slug', element: <ClubPage /> },
      { path: '/login', element: <h1>Log in page</h1> },
      { path: '/play', element: <h1>Play</h1> },
    ],
    { initialEntries: [path] },
  )
  render(
    <QueryClientProvider client={qc}>
      <ToastProvider>
        <AuthProvider>
          <RouterProvider router={router} />
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>,
  )
  return {
    router,
    qc,
    takeCourt2: () => {
      a = avail('booked')
    },
  }
}

describe('Club page', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('syncs tile, 3D court and grid through the URL and sends guests to log in', async () => {
    const user = userEvent.setup()
    const { router } = setup('/clubs/saar-padel-club?date=2099-01-01')
    expect(await screen.findByRole('heading', { name: 'Saar Padel Club' })).toBeInTheDocument()
    const time = await screen.findByRole('radiogroup', { name: 'Time' })
    await user.click(within(time).getByRole('radio', { name: /^20:30/ }))
    expect(router.state.location.search).toContain(`slot=${encodeURIComponent(S2)}`)
    expect(screen.getByText('Now tap a free court')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '3d court 2 free' }))
    expect(router.state.location.search).toContain('court=2')
    expect(
      within(screen.getByRole('radiogroup', { name: 'Court' })).getByRole('radio', { name: /Court 2/ }),
    ).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('gridcell', { selected: true })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Continue' }))
    expect(await screen.findByRole('heading', { name: 'Log in page' })).toBeInTheDocument()
    expect(router.state.location.search).toContain(encodeURIComponent('/clubs/saar-padel-club/book?'))
  })

  it('a full slot opens the waitlist sheet; grid supports arrow keys', async () => {
    const user = userEvent.setup()
    setup('/clubs/saar-padel-club?date=2099-01-01')
    const time = await screen.findByRole('radiogroup', { name: 'Time' })
    await user.click(within(time).getByRole('radio', { name: /^19:00/ }))
    expect(await screen.findByRole('dialog')).toBeInTheDocument()
    await user.keyboard('{Escape}')

    const first = await screen.findByRole('button', { name: 'Court 1, 19:00, taken' }, { timeout: 3000 })
    first.focus()
    await user.keyboard('{ArrowRight}')
    expect(screen.getByRole('button', { name: 'Court 1, 20:30, free, BHD 14.000' })).toHaveFocus()
    await user.keyboard('{ArrowDown}')
    expect(screen.getByRole('button', { name: 'Court 2, 20:30, free, BHD 14.000' })).toHaveFocus()
  })

  it('polling: the picked court gets booked → toast and the court is cleared', async () => {
    const { router, qc, takeCourt2 } = setup(
      `/clubs/saar-padel-club?date=2099-01-01&slot=${encodeURIComponent(S2)}&court=2`,
    )
    expect(await screen.findByText(/Court 2 · /)).toBeInTheDocument()
    takeCourt2()
    await act(() => qc.refetchQueries({ queryKey: ['availability'] }))
    expect(
      await screen.findByText('Court 2 at 20:30 was just booked. Pick another court.'),
    ).toBeInTheDocument()
    expect(router.state.location.search).not.toContain('court=')
  })

  it('shows three reviews, and the sheet pages through the rest', async () => {
    const user = userEvent.setup()
    setup('/clubs/saar-padel-club?date=2099-01-01')
    expect(await screen.findByText('Great glass.')).toBeInTheDocument()
    expect(screen.getAllByText('Noor H. · played here')).toHaveLength(3)
    await user.click(screen.getByRole('button', { name: 'See all 4 reviews' }))
    const sheet = await screen.findByRole('dialog')
    expect(within(sheet).queryByText('Review 5')).not.toBeInTheDocument()
    await user.click(within(sheet).getByRole('button', { name: 'Show more reviews' }))
    expect(await within(sheet).findByText('Review 5')).toBeInTheDocument()
    expect(within(sheet).queryByRole('button', { name: 'Show more reviews' })).not.toBeInTheDocument()
  })

  it("shows the club's photos with their alt text", async () => {
    setup('/clubs/saar-padel-club?date=2099-01-01')
    const photos = await screen.findByRole('list', { name: 'Photos' })
    const img = within(photos).getByRole('img', { name: 'Glass court at night' })
    expect(img).toHaveAttribute('src', 'https://example.com/court.jpg')
  })

  it('the grid keeps one tab stop when it shrinks', async () => {
    const user = userEvent.setup()
    const one: Availability = { ...avail('free'), slots: avail('free').slots, cells: avail('free').cells }
    const { rerender } = render(
      <AvailabilityGrid data={one} slotIdx={[0, 1]} selected={null} onPick={() => undefined} />,
    )
    const cells = () => screen.getAllByRole('gridcell').map((g) => g.querySelector('button')!)
    cells()[0]!.focus()
    await user.keyboard('{End}{ArrowDown}') // row 2, last column
    rerender(<AvailabilityGrid data={one} slotIdx={[1]} selected={null} onPick={() => undefined} />)
    expect(cells().filter((b) => b.tabIndex === 0)).toHaveLength(1)
  })
})
