import { focusManager, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { AuthProvider } from '@/auth/AuthProvider'
import { ToastProvider } from '@/components/ui/Toast'
import type { ClubSettings } from '@/features/manager/settings'
import { bandPrice, firstSlotOptions, missingPrice, previewLine, slotStarts } from '@/features/manager/slots'
import ClubSettingsPage from './ClubSettingsPage'

const week = Array.from({ length: 7 }, (_, day) => ({
  day,
  closed: false,
  open: '16:00',
  close: '01:00',
  firstSlot: '16:00',
}))

const club: ClubSettings = {
  id: 'c1',
  slug: 'saar',
  name: 'Saar Padel Club',
  governorate: 'Northern',
  area: 'Saar',
  address: 'Building 100',
  contact: { phone: '+97317700000', email: 'hello@saar.bh' },
  crNumber: '150000-1',
  amenities: ['Parking'],
  photos: [],
  weeklySchedule: week,
  weekPreview: [],
  specialSchedules: [],
  priceBands: [
    { days: [0, 1, 2, 3, 4, 5, 6], from: '00:00', price: '12.000' },
    { days: [0, 1, 2, 3, 4, 5, 6], from: '20:30', price: '14.000' },
  ],
  cancellationDeadlineHours: 6,
  bookingHorizonDays: 14,
  status: 'rejected',
  rejection: { reasonCode: 'address_unclear', note: 'Add the road number.' },
  version: 3,
  courts: [
    {
      id: 'k1',
      number: 1,
      name: 'Court 1',
      type: 'indoor',
      surface: 'Panoramic glass',
      isActive: true,
      priceBands: null,
      blocks: [],
      version: 1,
    },
  ],
}

type Handler = (url: string, init?: RequestInit) => Response | undefined

function setup(path: string, handler: Handler = () => undefined) {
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
        new Response(JSON.stringify(b), { status, headers: { 'Content-Type': 'application/json' } })
      if (url.endsWith('/auth/refresh'))
        return Promise.resolve(json({ user: { name: 'Mariam', role: 'club_manager' }, accessToken: 't' }))
      const custom = handler(url, init)
      if (custom) return Promise.resolve(custom)
      if (url.endsWith('/manager/club') && (init?.method ?? 'GET') === 'GET')
        return Promise.resolve(json(club))
      return Promise.resolve(json({ ...club, version: club.version + 1 }))
    }),
  )
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const router = createMemoryRouter([{ path: '/manager/club/*', element: <ClubSettingsPage /> }], {
    initialEntries: [path],
  })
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

const err = (status: number, code: string, message: string, details: unknown = {}) =>
  new Response(JSON.stringify({ error: { code, message, details } }), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })

describe('slot rules (client copy of BR-01..BR-03, BR-10)', () => {
  it('builds 90-minute slots that end by closing, after midnight too', () => {
    expect(previewLine(week[0]!)).toBe('6 slots: 16:00, 17:30, 19:00, 20:30, 22:00, 23:30')
    expect(previewLine({ day: 1, closed: false, open: '07:00', close: '01:00', firstSlot: '07:30' })).toBe(
      '11 slots: 07:30, 09:00, 10:30, 12:00, 13:30, 15:00, 16:30, 18:00, 19:30, 21:00, 22:30',
    )
    expect(previewLine({ day: 2, closed: true })).toBe('Closed')
    expect(previewLine({ day: 3, closed: false, open: '16:00', close: '17:00', firstSlot: '16:00' })).toBe(
      'There must be room for at least one 90-minute slot.',
    )
    expect(slotStarts({ day: 4, closed: false, open: '22:00', close: '02:00', firstSlot: '00:30' })).toEqual([
      1470,
    ])
  })
  it('limits the first slot to opening time or later', () => {
    expect(firstSlotOptions({ day: 0, closed: false, open: '22:00', close: '01:00' })).toEqual([
      '22:00',
      '22:30',
      '23:00',
      '23:30',
    ])
  })
  it('prices slots by the latest band and finds gaps', () => {
    expect(bandPrice(club.priceBands, 0, 20 * 60)).toBe('12.000')
    expect(bandPrice(club.priceBands, 0, 22 * 60)).toBe('14.000')
    expect(bandPrice(club.priceBands, 0, 1470)).toBe('14.000')
    expect(missingPrice([{ days: [0], from: '17:00', price: '10.000' }], week)).toBe(
      'Every slot needs a price: Sun 16:00 has none',
    )
  })
})

describe('Club settings', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('profile: Save stays off until something changes; rejected clubs can resubmit', async () => {
    const user = userEvent.setup()
    const { calls } = setup('/manager/club/profile')
    const form = await screen.findByRole('form', { name: 'Profile' })
    expect(screen.getAllByText(/Address or location unclear\. Add the road number\./).length).toBeGreaterThan(
      0,
    )
    const save = within(form).getByRole('button', { name: 'Save' })
    expect(save).toBeDisabled()
    await user.clear(within(form).getByLabelText('Area'))
    await user.type(within(form).getByLabelText('Area'), 'Saar North')
    await user.click(within(form).getByRole('button', { name: 'Showers' }))
    expect(within(form).getByRole('button', { name: 'Resubmit for review' })).toBeDisabled()
    await user.click(save)
    expect(await screen.findByText('Saved.')).toBeInTheDocument()
    expect(calls.find((c) => c.method === 'PATCH')?.body).toEqual({
      version: 3,
      area: 'Saar North',
      amenities: ['Parking', 'Showers'],
    })
  })

  it('a stale version shows the conflict sheet and Load latest resets the form', async () => {
    const user = userEvent.setup()
    const latest = { ...club, version: 4, cancellationDeadlineHours: 12 }
    setup('/manager/club/policies', (_url, init) =>
      init?.method === 'PATCH'
        ? err(409, 'VERSION_CONFLICT', "Someone else changed these settings. Here's the latest version.", {
            latest,
          })
        : undefined,
    )
    const form = await screen.findByRole('form', { name: 'Policies' })
    await user.clear(within(form).getByLabelText('Cancellation deadline (hours)'))
    await user.type(within(form).getByLabelText('Cancellation deadline (hours)'), '24')
    await user.click(within(form).getByRole('button', { name: 'Save' }))
    const sheet = await screen.findByRole('dialog', { name: 'Someone else changed these settings.' })
    await user.click(within(sheet).getByRole('button', { name: 'Load latest' }))
    const fresh = await screen.findByRole('form', { name: 'Policies' })
    expect(within(fresh).getByLabelText('Cancellation deadline (hours)')).toHaveValue('12')
  })

  it('a refetch on window focus keeps unsaved edits and their version, so saving shows the conflict', async () => {
    const user = userEvent.setup()
    const latest = { ...club, version: 4, area: 'Budaiya', address: 'Building 200' }
    let gets = 0
    const { calls } = setup('/manager/club/profile', (url, init) => {
      const method = init?.method ?? 'GET'
      if (url.endsWith('/manager/club') && method === 'GET') {
        gets += 1
        // another window saved after this one loaded
        return gets > 1
          ? new Response(JSON.stringify(latest), { headers: { 'Content-Type': 'application/json' } })
          : undefined
      }
      if (method === 'PATCH')
        return err(
          409,
          'VERSION_CONFLICT',
          "Someone else changed these settings. Here's the latest version.",
          {
            latest,
          },
        )
      return undefined
    })
    const form = await screen.findByRole('form', { name: 'Profile' })
    await user.clear(within(form).getByLabelText('Area'))
    await user.type(within(form).getByLabelText('Area'), 'Saar North')

    // the user switches tabs and comes back: TanStack Query refetches and gets version 4
    act(() => {
      focusManager.setFocused(false)
      focusManager.setFocused(true)
    })
    await waitFor(() => expect(gets).toBe(2))
    act(() => focusManager.setFocused(undefined))

    const still = screen.getByRole('form', { name: 'Profile' })
    expect(within(still).getByLabelText('Area')).toHaveValue('Saar North')
    expect(within(still).getByLabelText('Address')).toHaveValue('Building 100')
    await user.click(within(still).getByRole('button', { name: 'Save' }))

    const sheet = await screen.findByRole('dialog', { name: 'Someone else changed these settings.' })
    expect(calls.find((c) => c.method === 'PATCH')?.body).toEqual({ version: 3, area: 'Saar North' })
    await user.click(within(sheet).getByRole('button', { name: 'Load latest' }))
    const fresh = await screen.findByRole('form', { name: 'Profile' })
    await waitFor(() => expect(within(fresh).getByLabelText('Area')).toHaveValue('Budaiya'))
  })

  it('a refetch with no unsaved edits shows the latest settings', async () => {
    let gets = 0
    setup('/manager/club/profile', (url, init) => {
      if (!url.endsWith('/manager/club') || (init?.method ?? 'GET') !== 'GET') return undefined
      gets += 1
      return gets > 1
        ? new Response(JSON.stringify({ ...club, version: 4, area: 'Budaiya' }), {
            headers: { 'Content-Type': 'application/json' },
          })
        : undefined
    })
    await screen.findByRole('form', { name: 'Profile' })
    act(() => {
      focusManager.setFocused(false)
      focusManager.setFocused(true)
    })
    await waitFor(() =>
      expect(within(screen.getByRole('form', { name: 'Profile' })).getByLabelText('Area')).toHaveValue(
        'Budaiya',
      ),
    )
    act(() => focusManager.setFocused(undefined))
  })

  it('hours: live preview, then bookings off the new grid need confirming (BR-07)', async () => {
    const user = userEvent.setup()
    let attempt = 0
    const { calls } = setup('/manager/club/hours', (_url, init) => {
      if (init?.method !== 'PUT') return undefined
      attempt += 1
      return attempt === 1
        ? err(409, 'SCHEDULE_CONFLICT', 'This affects 1 booking.', {
            bookings: [
              {
                id: 'b1',
                code: 'PH-AB12',
                courtNumber: 2,
                whenLabel: 'Sun 15 Nov, 16:00',
                slotStart: 'x',
                players: ['Ali Hasan'],
              },
            ],
          })
        : undefined
    })
    const sun = await screen.findByRole('group', { name: 'Sun' })
    expect(within(sun).getByText('6 slots: 16:00, 17:30, 19:00, 20:30, 22:00, 23:30')).toBeInTheDocument()
    await user.selectOptions(within(sun).getByLabelText('Sun first slot'), '17:00')
    expect(within(sun).getByText('5 slots: 17:00, 18:30, 20:00, 21:30, 23:00')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Save' }))
    const sheet = await screen.findByRole('dialog', { name: 'This affects 1 booking.' })
    expect(within(sheet).getByText('Court 2 · Sun 15 Nov, 16:00')).toBeInTheDocument()
    await user.click(within(sheet).getByRole('button', { name: 'Cancel these and save' }))
    expect(await screen.findByText('Saved.')).toBeInTheDocument()
    const puts = calls.filter((c) => c.method === 'PUT')
    expect(puts.map((c) => (c.body as { cancelConflicts: boolean }).cancelConflicts)).toEqual([false, true])
    expect((puts[0]!.body as { weeklySchedule: unknown[] }).weeklySchedule[0]).toEqual({
      day: 0,
      closed: false,
      open: '16:00',
      close: '01:00',
      firstSlot: '17:00',
    })
  })

  it('pricing: a gap blocks saving with the API wording', async () => {
    const user = userEvent.setup()
    setup('/manager/club/pricing')
    const form = await screen.findByRole('form', { name: 'Pricing' })
    expect(within(form).getByLabelText('Sun 22:00: BHD 14.000')).toBeInTheDocument()
    await user.clear(within(form).getByLabelText('From', { selector: '#club-from-0' }))
    await user.type(within(form).getByLabelText('From', { selector: '#club-from-0' }), '17:00')
    expect(await within(form).findByText('Every slot needs a price: Sun 16:00 has none')).toBeInTheDocument()
    expect(within(form).getByRole('button', { name: 'Save' })).toBeDisabled()
  })
})
