import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { AuthProvider } from '@/auth/AuthProvider'
import { ToastProvider } from '@/components/ui/Toast'
import type { Booking, BookingPlayer } from '@/features/booking/types'
import ConfirmedPage from './ConfirmedPage'

vi.mock('@/components/three/CourtCanvas', () => ({ CourtCanvas: () => <div data-testid="canvas" /> }))

const player = (p: Partial<BookingPlayer>): BookingPlayer => ({
  index: 0,
  userId: 'u1',
  name: 'Hussain Humood',
  initials: 'HH',
  role: 'booker',
  inviteStatus: 'accepted',
  share: '4.668',
  shareFils: 4668,
  paidFils: 4668,
  owesFils: 0,
  paid: true,
  paidMethod: 'card',
  coveredByBooker: false,
  isMe: true,
  ...p,
})
const booking = {
  id: 'b1',
  code: 'PH-3XR8',
  club: { id: 'c1', slug: 'saar-padel-club', name: 'Saar Padel Club', area: 'Saar', address: 'x' },
  court: { id: 'k2', number: 2, name: 'Court 2', type: 'indoor' },
  businessDate: '2099-11-12',
  timeLabel: '22:00–23:30',
  payMode: 'share_card',
  priceFils: 14000,
  myIndex: 0,
  myShareFils: 4668,
  players: [
    player({}),
    player({
      index: 1,
      userId: 'u2',
      name: 'Ali Hasan',
      initials: 'AH',
      role: 'invitee',
      inviteStatus: 'pending',
      paid: false,
      paidFils: 0,
      owesFils: 4666,
      shareFils: 4666,
      isMe: false,
    }),
    player({
      index: 2,
      userId: null,
      name: 'noor@x.bh',
      initials: 'NO',
      role: 'invitee',
      inviteStatus: 'pending',
      paid: false,
      paidFils: 0,
      owesFils: 4666,
      shareFils: 4666,
      isMe: false,
    }),
  ],
} as unknown as Booking

describe('Booking confirmed', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('shows the ticket, the pay line and invitees, and downloads the calendar file', async () => {
    const user = userEvent.setup()
    const calls: string[] = []
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string) => {
        calls.push(url)
        if (url.endsWith('/auth/refresh'))
          return Promise.resolve(
            new Response(
              JSON.stringify({ user: { name: 'Hussain Humood', role: 'player' }, accessToken: 't' }),
              { status: 200 },
            ),
          )
        if (url.endsWith('.ics')) return Promise.resolve(new Response('BEGIN:VCALENDAR', { status: 200 }))
        return Promise.resolve(new Response(JSON.stringify(booking), { status: 200 }))
      }),
    )
    URL.createObjectURL = vi.fn(() => 'blob:x')
    URL.revokeObjectURL = vi.fn()
    const router = createMemoryRouter([{ path: '/bookings/:id/confirmed', element: <ConfirmedPage /> }], {
      initialEntries: ['/bookings/b1/confirmed'],
    })
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <ToastProvider>
          <AuthProvider>
            <RouterProvider router={router} />
          </AuthProvider>
        </ToastProvider>
      </QueryClientProvider>,
    )
    expect(await screen.findByRole('heading', { name: 'Locked in, Hussain.' })).toBeInTheDocument()
    expect(await screen.findByText('PH-3XR8')).toBeInTheDocument()
    expect(screen.getByText('Saar Padel Club · Court 2')).toBeInTheDocument()
    expect(screen.getByText('Thu 12 Nov · 22:00–23:30')).toBeInTheDocument()
    expect(screen.getByText('Paid BHD 4.668 by card · friends owe BHD 9.332')).toBeInTheDocument()
    expect(screen.getByText('Ali · invite sent')).toBeInTheDocument()
    expect(screen.getByText('noor@x.bh · invite sent')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Add to calendar' }))
    expect(await screen.findByText('PadelHub-PH-3XR8.ics downloaded')).toBeInTheDocument()
    expect(calls.some((u) => u.endsWith('/bookings/b1/calendar.ics'))).toBe(true)
  })
})
