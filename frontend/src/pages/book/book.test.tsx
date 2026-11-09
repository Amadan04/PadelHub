import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { AuthProvider } from '@/auth/AuthProvider'
import { ToastProvider } from '@/components/ui/Toast'
import type { Availability, ClubDetail } from '@/features/clubs/api'
import BookPage from './BookPage'

const S = '2099-01-01T19:00:00Z'
const club = {
  id: 'c1',
  slug: 'saar-padel-club',
  name: 'Saar Padel Club',
  type: 'Indoor',
  cancellationDeadlineHours: 6,
} as ClubDetail
const avail: Availability = {
  clubId: 'c1',
  businessDate: '2099-01-01',
  closed: false,
  specialLabel: null,
  peakLabel: null,
  courts: [{ id: 'k2', number: 2, name: 'Court 2', type: 'indoor', surface: 'x' }],
  slots: [
    {
      start: S,
      end: '2099-01-01T20:30:00Z',
      label: '22:00',
      price: '14.000',
      freeCourts: 1,
      hot: true,
      waiting: 0,
      status: 'open',
    },
  ],
  cells: [[{ status: 'free', price: '14.000' }]],
}
const me = {
  id: 'u1',
  name: 'Hussain Ali',
  username: 'hussain',
  email: 'h@x.bh',
  phone: null,
  role: 'player',
  status: 'active',
  emailVerified: true,
  clubId: null,
  club: null,
  initials: 'HA',
  prefs: {},
}
const recent = [
  { userId: 'u2', name: 'Ali Hasan', initials: 'AH', username: 'ali' },
  { userId: 'u3', name: 'Noor Saleh', initials: 'NS', username: 'noor' },
  { userId: 'u4', name: 'Sara Khalil', initials: 'SK', username: 'sara' },
  { userId: 'u5', name: 'Omar Faisal', initials: 'OF', username: 'omar' },
]

type Reply = { status: number; body: unknown } | 'network'
function setup(bookingReplies: Reply[] = []) {
  const posts: Array<{ url: string; body: unknown; key: string | null }> = []
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string, init?: RequestInit) => {
      const json = (b: unknown, status = 200) =>
        Promise.resolve(
          new Response(JSON.stringify(b), { status, headers: { 'Content-Type': 'application/json' } }),
        )
      if (url.endsWith('/auth/refresh')) return json({ user: me, accessToken: 't' })
      if (url.includes('/availability')) return json(avail)
      if (url.includes('/me/recent-players')) return json(recent)
      if (url.includes('/users/search')) return json([])
      if (url.endsWith('/payments/tokens')) {
        const b = JSON.parse(String(init?.body)) as { number: string }
        return json({ token: `sim_tok_${b.number}`, brand: 'visa', last4: b.number.slice(-4), expiresAt: S })
      }
      if (url.endsWith('/bookings')) {
        const headers = new Headers(init?.headers)
        posts.push({ url, body: JSON.parse(String(init?.body)), key: headers.get('Idempotency-Key') })
        const r = bookingReplies.shift() ?? { status: 201, body: { id: 'b1', code: 'PH-1' } }
        if (r === 'network') return Promise.reject(new TypeError('Failed to fetch'))
        return json(r.body, r.status)
      }
      return json(club)
    }),
  )
  const router = createMemoryRouter(
    [
      { path: '/clubs/:slug/book', element: <BookPage /> },
      { path: '/bookings/:id/confirmed', element: <h1>Confirmed page</h1> },
      { path: '/clubs/:slug', element: <h1>Club page</h1> },
    ],
    { initialEntries: [`/clubs/saar-padel-club/book?date=2099-01-01&slot=${encodeURIComponent(S)}&court=2`] },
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
  return { router, posts }
}

const err = (status: number, code: string, message: string, details = {}) => ({
  status,
  body: { error: { code, message, details } },
})

async function fillCard(user: ReturnType<typeof userEvent.setup>, number: string) {
  await user.type(screen.getByLabelText('Card number'), number)
  await user.type(screen.getByLabelText(/Expiry/), '1230')
  await user.type(screen.getByLabelText('CVC'), '123')
  await user.type(screen.getByLabelText('Name on card'), 'Hussain Ali')
}

describe("Who's playing", () => {
  afterEach(() => vi.unstubAllGlobals())

  it('splits 14.000 among 3 exactly, switches the default pay mode and caps at 4 players', async () => {
    const user = userEvent.setup()
    setup()
    expect(await screen.findByText('22:00 is moving fast. Only one court left.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Confirm & pay BHD 14.000' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: /Pay the full court now/ })).toBeChecked()

    await user.click(await screen.findByRole('button', { name: /Ali/ }))
    await user.click(screen.getByRole('button', { name: /Noor/ }))
    const split = screen.getByRole('list')
    expect(
      within(split)
        .getAllByText(/^BHD /)
        .map((e) => e.textContent),
    ).toEqual(['BHD 4.668', 'BHD 4.666', 'BHD 4.666'])
    expect(
      screen.getByText('2 leftover fils go to you, so the shares add up to exactly BHD 14.000.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: /Pay my share now/ })).toBeChecked()
    expect(screen.getByRole('button', { name: 'Confirm & pay BHD 4.668' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Sara/ }))
    expect(screen.getByRole('button', { name: /Omar/ })).toBeDisabled()
    expect(screen.getByText('Max 4 players')).toBeInTheDocument()
  })

  it('pay at the club books with an Idempotency-Key and opens the confirmation', async () => {
    const user = userEvent.setup()
    const { router, posts } = setup()
    await user.click(await screen.findByRole('radio', { name: /Pay at the club/ }))
    await user.click(screen.getByRole('button', { name: 'Confirm booking · BHD 14.000' }))
    expect(await screen.findByRole('heading', { name: 'Confirmed page' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/bookings/b1/confirmed')
    expect(posts[0]!.body).toEqual({ courtId: 'k2', slotStart: S, payMode: 'at_club', invitees: [] })
    expect(posts[0]!.key).toMatch(/.{8,}/)
  })

  it('DAILY_LIMIT shows inline; a retry uses a new key', async () => {
    const user = userEvent.setup()
    const { posts } = setup([err(409, 'DAILY_LIMIT', 'You already have 2 bookings that day.')])
    await user.click(await screen.findByRole('radio', { name: /Pay at the club/ }))
    await user.click(screen.getByRole('button', { name: /Confirm booking/ }))
    expect(await screen.findByRole('alert')).toHaveTextContent('You already have 2 bookings that day.')
    await user.click(screen.getByRole('button', { name: /Confirm booking/ }))
    await screen.findByRole('heading', { name: 'Confirmed page' })
    expect(posts[1]!.key).not.toBe(posts[0]!.key)
  })

  it('a network retry of the same request reuses the key; a changed request gets a new one', async () => {
    const user = userEvent.setup()
    const { posts } = setup(['network', 'network'])
    await user.click(await screen.findByRole('radio', { name: /Pay at the club/ }))
    await user.click(screen.getByRole('button', { name: /Confirm booking/ }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/connection/)
    await user.click(screen.getByRole('button', { name: /Confirm booking/ }))
    await screen.findByRole('alert')
    expect(posts[1]!.key).toBe(posts[0]!.key)
    await user.click(screen.getByRole('button', { name: /Ali/ })) // the request changes
    await user.click(screen.getByRole('radio', { name: /Pay at the club/ }))
    await user.click(screen.getByRole('button', { name: /Confirm booking/ }))
    await screen.findByRole('heading', { name: 'Confirmed page' })
    expect(posts[2]!.key).not.toBe(posts[0]!.key)
  })

  it('SLOT_TAKEN opens the race sheet with the nearest alternative', async () => {
    const user = userEvent.setup()
    const alt = {
      clubId: 'c1',
      slug: 'saar-padel-club',
      name: 'Saar Padel Club',
      courtId: 'k1',
      courtNumber: 1,
      start: '2099-01-01T20:30:00Z',
      price: '11.500',
    }
    const other = { ...alt, clubId: 'c9', slug: 'riffa-rally-house', name: 'Riffa Rally House', start: S }
    const { router } = setup([
      err(409, 'SLOT_TAKEN', 'This slot was just taken.', {
        alternatives: { sameClub: [alt], otherClubs: [other] },
      }),
    ])
    await user.click(await screen.findByRole('radio', { name: /Pay at the club/ }))
    await user.click(screen.getByRole('button', { name: /Confirm booking/ }))
    const sheet = await screen.findByRole('dialog', { name: 'This slot was just taken.' })
    expect(
      within(sheet).getByText(/Court 2 at 22:00 a moment before you\. Nothing was charged\./),
    ).toBeInTheDocument()
    expect(within(sheet).getByRole('button', { name: 'or 22:00 at Riffa Rally House' })).toBeInTheDocument()
    await user.click(within(sheet).getByRole('button', { name: 'Take 23:30 · BHD 11.500 instead' }))
    expect(router.state.location.search).toContain('court=1')
    expect(router.state.location.search).toContain(encodeURIComponent('2099-01-01T20:30:00Z'))
  })

  it('card: Luhn is caught before tokenizing; a decline stays in the sheet; 4242 books', async () => {
    const user = userEvent.setup()
    const { posts } = setup([err(402, 'CARD_DECLINED', 'Declined')])
    await user.click(await screen.findByRole('button', { name: 'Confirm & pay BHD 14.000' }))
    const sheet = await screen.findByRole('dialog', { name: 'Pay BHD 14.000' })
    await fillCard(user, '4242424242424241')
    await user.click(within(sheet).getByRole('button', { name: 'Pay BHD 14.000' }))
    expect(within(sheet).getByText('Check the card number.')).toBeInTheDocument()
    expect(posts).toHaveLength(0)

    const num = screen.getByLabelText('Card number')
    await user.clear(num)
    await user.type(num, '4000000000000002')
    await user.click(within(sheet).getByRole('button', { name: 'Pay BHD 14.000' }))
    expect(await within(sheet).findByRole('alert')).toHaveTextContent(
      'Your card was declined. Try another card.',
    )

    await user.clear(num)
    await user.type(num, '4242424242424242')
    await user.click(within(sheet).getByRole('button', { name: 'Pay BHD 14.000' }))
    await screen.findByRole('heading', { name: 'Confirmed page' })
    expect(posts[1]!.body).toMatchObject({ payMode: 'full_card', cardToken: 'sim_tok_4242424242424242' })
    expect(posts[1]!.key).not.toBe(posts[0]!.key)
  })
})
