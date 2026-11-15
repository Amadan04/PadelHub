import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { AuthProvider } from '@/auth/AuthProvider'
import { ToastProvider } from '@/components/ui/Toast'
import type { Booking, BookingPlayer } from '@/features/booking/types'
import BookingsPage from './BookingsPage'

const P = (p: Partial<BookingPlayer>): BookingPlayer => ({
  index: 0,
  userId: 'u1',
  name: 'Hussain Humood',
  initials: 'HH',
  role: 'booker',
  inviteStatus: 'accepted',
  share: '7.000',
  shareFils: 7000,
  paidFils: 7000,
  owesFils: 0,
  paid: true,
  paidMethod: 'card',
  coveredByBooker: false,
  isMe: true,
  ...p,
})
const future = new Date(Date.now() + 2 * 86_400_000).toISOString()
const upcoming = {
  id: 'b1',
  code: 'PH-3XR8',
  club: { id: 'c1', slug: 'juffair', name: 'Juffair Smash Arena', area: 'Juffair', address: 'x' },
  court: { id: 'k2', number: 2, name: 'Court 2', type: 'indoor' },
  slotStart: future,
  slotEnd: future,
  businessDate: '2099-11-12',
  timeLabel: '19:00–20:30',
  status: 'confirmed',
  payMode: 'share_card',
  priceFils: 14000,
  myRole: 'booker',
  myIndex: 0,
  myShareFils: 7000,
  myOwesFils: 0,
  owedTotalFils: 7000,
  canCancel: true,
  isLate: true,
  cancellationDeadlineHours: 6,
  lateCancellation: null,
  reviewable: false,
  reviewed: false,
  myRating: null,
  players: [
    P({}),
    P({
      index: 1,
      userId: 'u2',
      name: 'Ali Hasan',
      initials: 'AH',
      role: 'invitee',
      paid: false,
      paidFils: 0,
      owesFils: 7000,
      paidMethod: null,
      isMe: false,
    }),
  ],
} as unknown as Booking
const past = [
  { ...upcoming, id: 'p1', status: 'completed', reviewable: true, myRating: null, owedTotalFils: 0 },
  {
    ...upcoming,
    id: 'p2',
    status: 'completed',
    reviewable: false,
    reviewed: true,
    myRating: 4,
    owedTotalFils: 0,
  },
] as unknown as Booking[]

function setup(path = '/bookings', upcomingItems: Booking[] = [upcoming]) {
  const calls: Array<{ url: string; method: string; body: unknown }> = []
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string, init?: RequestInit) => {
      const method = init?.method ?? 'GET'
      calls.push({ url, method, body: init?.body ? JSON.parse(String(init.body)) : null })
      const json = (b: unknown, status = 200) =>
        Promise.resolve(
          new Response(JSON.stringify(b), { status, headers: { 'Content-Type': 'application/json' } }),
        )
      if (url.endsWith('/auth/refresh'))
        return json({ user: { name: 'Hussain Humood', role: 'player' }, accessToken: 't' })
      if (url.includes('/cash')) return json({ ...upcoming, owedTotalFils: 0 })
      if (url.endsWith('/cancel'))
        return json({ ...upcoming, status: 'cancelled', late: true, refundedFils: 0, waitlistNotified: 3 })
      if (url.includes('/waitlist/')) return Promise.resolve(new Response(null, { status: 204 }))
      if (url.includes('/waitlist'))
        return json([
          {
            id: 'w1',
            clubId: 'c3',
            clubSlug: 'seef',
            clubName: 'Seef Glass Courts',
            courtId: null,
            courtNumber: null,
            slotStart: future,
            businessDate: '2099-11-12',
            whenLabel: 'Thu 12 Nov, 22:00',
            timeLabel: '22:00–23:30',
            notified: false,
          },
        ])
      if (url.includes('scope=past')) return json({ items: past, nextCursor: null })
      return json({ items: upcomingItems, nextCursor: null })
    }),
  )
  const router = createMemoryRouter(
    [
      { path: '/bookings', element: <BookingsPage /> },
      { path: '/bookings/:id/review', element: <h1>Review page</h1> },
      { path: '/play', element: <h1>Play</h1> },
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

describe('My bookings', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('the booker marks an unpaid share as paid at the club', async () => {
    const user = userEvent.setup()
    const { calls } = setup()
    const card = (await screen.findByRole('heading', { name: 'Juffair Smash Arena' })).closest('article')!
    expect(within(card).getByText('Court 2 · Thu 12 Nov · 19:00–20:30')).toBeInTheDocument()
    expect(within(card).getByText('Confirmed')).toBeInTheDocument()
    expect(within(card).getAllByText('BHD 7.000', { selector: '.money' })).toHaveLength(3) // two shares + still owed
    expect(within(card).getByRole('button', { name: 'Pay remaining BHD 7.000' })).toBeInTheDocument()

    await user.click(
      within(card).getByRole('button', { name: /Ali Hasan owes BHD 7[.]000[.] Mark paid at the club$/ }),
    )
    const sheet = await screen.findByRole('dialog', { name: 'Mark Ali Hasan paid at the club?' })
    await user.click(within(sheet).getByRole('button', { name: 'Mark paid' }))
    expect(await screen.findByText('Ali marked paid at the club.')).toBeInTheDocument()
    expect(calls.find((c) => c.url.endsWith('/bookings/b1/players/1/cash'))?.body).toEqual({ paid: true })
  })

  it('a late cancel warns first and reports the waitlist', async () => {
    const user = userEvent.setup()
    setup()
    await user.click(await screen.findByRole('button', { name: 'Cancel booking' }))
    const sheet = await screen.findByRole('dialog')
    expect(sheet).toHaveTextContent("It's less than 6 hours to start.")
    expect(sheet).toHaveTextContent("card payments won't be refunded")
    await user.click(within(sheet).getByRole('button', { name: 'Yes, cancel it' }))
    expect(
      await screen.findByText('Cancelled (late). Slot released, 3 waitlisted players notified.'),
    ).toBeInTheDocument()
  })

  it('shows the waitlist with Leave, and the empty state', async () => {
    const user = userEvent.setup()
    const { calls } = setup('/bookings', [])
    expect(await screen.findByText("You're on the waitlist")).toBeInTheDocument()
    expect(screen.getByText('Thu 12 Nov · Any court')).toBeInTheDocument()
    expect(await screen.findByText('No games yet.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Leave' }))
    expect(await screen.findByText('You left the waitlist.')).toBeInTheDocument()
    expect(calls.some((c) => c.method === 'DELETE' && c.url.endsWith('/waitlist/w1'))).toBe(true)
  })

  it('past: rate your game or your stars', async () => {
    const user = userEvent.setup()
    const { router } = setup('/bookings?tab=past')
    expect(await screen.findByRole('img', { name: 'You rated it 4 out of 5' })).toHaveTextContent('★★★★☆')
    await user.click(screen.getByRole('button', { name: 'Rate your game' }))
    expect(router.state.location.pathname).toBe('/bookings/p1/review')
  })
})
