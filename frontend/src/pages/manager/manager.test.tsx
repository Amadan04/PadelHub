import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { AuthProvider } from '@/auth/AuthProvider'
import { ToastProvider } from '@/components/ui/Toast'
import type { ManagerBooking, Report, Today } from '@/features/manager/api'
import { bhdGrouped, weekOf } from '@/features/manager/format'
import ReportsPage from './ReportsPage'
import TodayPage from './TodayPage'

vi.mock('@/components/three/CourtCanvas', () => ({
  CourtCanvas: ({ summary }: { summary?: string }) => <div data-testid="canvas">{summary}</div>,
}))

const future = (h: number) => new Date(Date.now() + h * 3600_000).toISOString()

const today: Today = {
  club: {
    id: 'c1',
    name: 'Saar Padel Club',
    slug: 'saar',
    status: 'rejected',
    rejection: { reasonCode: 'missing_cr', note: null },
  },
  date: '2026-11-12',
  dateLabel: 'Thu 12 Nov',
  isToday: true,
  courts: [
    { id: 'k1', number: 1, name: 'Court 1' },
    { id: 'k2', number: 2, name: 'Court 2' },
  ],
  slots: [
    { start: future(-3), end: future(-1.5), label: '16:00', range: '16:00–17:30' },
    { start: future(2), end: future(3.5), label: '22:00', range: '22:00–23:30' },
  ],
  cells: [
    [
      {
        kind: 'booking',
        bookingId: 'b1',
        label: 'Ahmed K. +3',
        status: 'checked_in',
        statusLabel: 'Checked in',
        flagged: false,
      },
      { kind: 'free' },
    ],
    [
      { kind: 'past' },
      {
        kind: 'booking',
        bookingId: 'b2',
        label: 'Khalid A.',
        status: 'booked',
        statusLabel: 'Booked',
        flagged: true,
      },
    ],
  ],
  inPlay: [1],
  kpis: { bookings: 2, checkedIn: 1, completed: 0, noShows: 0 },
  flags: [
    {
      userId: 'u9',
      name: 'Khalid A.',
      noShows: ['2026-10-12', '2026-10-21', '2026-11-01'],
      noShowLabels: ['Mon 12 Oct', 'Wed 21 Oct', 'Sun 1 Nov'],
      message: 'Khalid A. has 3 no-shows in the last 60 days.',
    },
  ],
}

const booking: ManagerBooking = {
  id: 'b1',
  code: 'PH-AB12',
  courtNumber: 1,
  slotStart: future(-3),
  slotEnd: future(-1.5),
  range: '16:00–17:30',
  whenLabel: 'Thu 12 Nov, 16:00',
  label: 'Ahmed K. +3',
  status: 'checked_in',
  statusLabel: 'Checked in',
  source: 'app',
  payMode: 'at_club',
  price: '14.000',
  players: [
    { name: 'Ahmed Khalil', phone: '+97333334444', role: 'booker', paid: false, flagged: false },
    { name: 'Ali Hasan', phone: null, role: 'invitee', pending: false, paid: true, flagged: false },
  ],
  actions: ['complete', 'no_show', 'undo'],
  canCancel: false,
}

const report: Report = {
  from: '2026-11-08',
  to: '2026-11-14',
  label: 'Week 46 · 8–14 Nov',
  isWeek: true,
  kpis: { occupancy: 72, bookings: 126, noShowRate: 4.1, revenue: '1512.000' },
  deltas: { occupancy: 6, bookings: 14, noShowRate: -1.2, revenue: '120.000' },
  peakHours: [
    { time: '16:00', bookings: 10, pct: 34 },
    { time: '22:00', bookings: 30, pct: 96 },
  ],
  occupancyByCourt: [{ courtId: 'k1', number: 1, label: 'Court 1', pct: 81 }],
  csvName: 'saar-report-week-46.csv',
}

function setup(path: string) {
  const calls: Array<{ url: string; method: string; body: unknown }> = []
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string, init?: RequestInit) => {
      calls.push({
        url,
        method: init?.method ?? 'GET',
        body: init?.body ? JSON.parse(String(init.body)) : null,
      })
      const json = (b: unknown, status = 200) =>
        Promise.resolve(
          new Response(JSON.stringify(b), { status, headers: { 'Content-Type': 'application/json' } }),
        )
      if (url.endsWith('/auth/refresh'))
        return json({
          user: {
            name: 'Mariam',
            role: 'club_manager',
            club: { id: 'c1', name: 'Saar Padel Club', slug: 'saar', status: 'approved' },
          },
          accessToken: 't',
        })
      if (url.includes('/manager/today')) return json(today)
      if (url.endsWith('/status')) return json({ ...booking, status: 'completed', statusLabel: 'Completed' })
      if (url.includes('/manager/bookings/b1')) return json(booking)
      if (url.endsWith('/manager/bookings'))
        return json({ ...booking, id: 'b3', label: 'Walk-in · Hamad' }, 201)
      if (url.includes('/manager/reports')) return json(report)
      return json({})
    }),
  )
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const router = createMemoryRouter(
    [
      { path: '/manager', element: <TodayPage /> },
      { path: '/manager/reports', element: <ReportsPage /> },
      { path: '*', element: <div>elsewhere</div> },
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
  return { calls, router }
}

describe('Manager Today', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('shows the status banner, KPIs, live courts, flags and the schedule', async () => {
    setup('/manager')
    expect(await screen.findByText(/Changes needed: Missing CR document/)).toBeInTheDocument()
    expect(screen.getByText('Live now · 1 of 2 courts in play')).toBeInTheDocument()
    expect(screen.getByText('Bookings today').nextSibling).toHaveTextContent('2')
    expect(
      screen.getByRole('button', { name: 'Court 1, 16:00, Ahmed K. +3, Checked in' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Court 2, 22:00, Khalid A., Booked, flagged for no-shows' }),
    ).toBeInTheDocument()
    // past empty cells have no "+"; future ones offer a walk-in
    expect(screen.getAllByRole('button', { name: /^Add a walk-in/ })).toHaveLength(1)

    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'View history' }))
    const sheet = await screen.findByRole('dialog', { name: 'Khalid A.' })
    expect(within(sheet).getByText('Wed 21 Oct')).toBeInTheDocument()
  })

  it('status sheet lists phones and marks completed', async () => {
    const user = userEvent.setup()
    const { calls } = setup('/manager')
    await user.click(await screen.findByRole('button', { name: /^Court 1, 16:00/ }))
    const sheet = await screen.findByRole('dialog', { name: 'Court 1 · 16:00–17:30' })
    expect(await within(sheet).findByRole('link', { name: '+97333334444' })).toHaveAttribute(
      'href',
      'tel:+97333334444',
    )
    expect(within(sheet).getByRole('button', { name: 'Check in' })).toHaveAttribute('aria-pressed', 'true')
    expect(within(sheet).getByRole('button', { name: 'Undo check-in' })).toBeInTheDocument()
    await user.click(within(sheet).getByRole('button', { name: 'Completed' }))
    expect(await screen.findByText('Ahmed K. marked completed')).toBeInTheDocument()
    expect(calls.find((c) => c.url.endsWith('/manager/bookings/b1/status'))?.body).toEqual({
      action: 'complete',
    })
  })

  it('walk-in sheet validates and adds a booking', async () => {
    const user = userEvent.setup()
    const { calls } = setup('/manager')
    await user.click(await screen.findByRole('button', { name: 'Add a walk-in on Court 1 at 22:00' }))
    const sheet = await screen.findByRole('dialog', { name: 'Add a walk-in or phone booking' })
    await user.click(within(sheet).getByRole('button', { name: 'Add to schedule' }))
    expect(within(sheet).getByText('Enter a name (2 letters or more).')).toBeInTheDocument()
    await user.type(within(sheet).getByLabelText('Name'), 'Hamad')
    await user.type(within(sheet).getByLabelText('Phone (optional)'), '39991234')
    await user.click(within(sheet).getByRole('radio', { name: 'Phone' }))
    await user.click(within(sheet).getByRole('button', { name: 'Add to schedule' }))
    expect(await screen.findByText('Walk-in for Hamad added')).toBeInTheDocument()
    expect(calls.find((c) => c.url.endsWith('/manager/bookings') && c.method === 'POST')?.body).toEqual({
      courtId: 'k1',
      slotStart: today.slots[1]!.start,
      walkIn: { name: 'Hamad', phone: '+97339991234' },
      source: 'phone',
    })
  })
})

describe('Manager Reports', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('shows KPIs with deltas, bars and the week selector', async () => {
    const user = userEvent.setup()
    const { calls, router } = setup('/manager/reports')
    expect(await screen.findByText('Week 46 · 8–14 Nov')).toBeInTheDocument()
    expect(screen.getByText('72%')).toBeInTheDocument()
    expect(screen.getByText('+6% vs last week')).toBeInTheDocument()
    expect(screen.getByText('−1.2% vs last week')).toBeInTheDocument()
    expect(screen.getByText('BHD 1,512.000')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: '22:00: 96% booked, 30 bookings' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Court 1: 81% occupied' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Next week' })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Previous week' }))
    expect(router.state.location.search).toMatch(/from=\d{4}-\d{2}-\d{2}&to=/)
    expect(calls.filter((c) => c.url.includes('/manager/reports')).length).toBeGreaterThanOrEqual(2)
  })
})

describe('report formatting', () => {
  it('weekOf gives the Sun..Sat week', () => {
    expect(weekOf('2026-11-12')).toEqual(['2026-11-08', '2026-11-14'])
    expect(weekOf('2026-11-08')).toEqual(['2026-11-08', '2026-11-14'])
    expect(weekOf('2026-11-14')).toEqual(['2026-11-08', '2026-11-14'])
  })
  it('groups thousands in BHD', () => {
    expect(bhdGrouped('1512.000')).toBe('BHD 1,512.000')
    expect(bhdGrouped('72.500')).toBe('BHD 72.500')
    expect(bhdGrouped('-1234567.000')).toBe('BHD −1,234,567.000')
  })
})
