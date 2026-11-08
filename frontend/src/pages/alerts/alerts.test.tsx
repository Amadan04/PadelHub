import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { UnreadToasts } from '@/app/shell/UnreadToasts'
import { AuthProvider } from '@/auth/AuthProvider'
import { ToastProvider } from '@/components/ui/Toast'
import type { NotificationItem } from '@/features/alerts/api'
import AlertsPage from './AlertsPage'

const N = (n: Partial<NotificationItem>): NotificationItem => ({
  id: 'n1',
  type: 'invite_received',
  title: 'Ali invited you to play',
  body: 'Riffa Rally House · Thu 12 Nov, 19:00 · your share BHD 2.375',
  data: { invitationId: 'i1', path: '/alerts' },
  actionState: 'pending',
  read: false,
  createdAt: new Date(Date.now() - 12 * 60_000).toISOString(),
  ...n,
})
const list = [
  N({}),
  N({
    id: 'n2',
    type: 'slot_freed',
    title: 'A court just freed up!',
    body: 'Seef · Court 2',
    data: { path: '/clubs/seef/book?date=2099-11-12&slot=x&court=2' },
    actionState: null,
  }),
  N({
    id: 'n3',
    type: 'invite_received',
    title: 'Sara invited you to play',
    actionState: 'declined',
    read: true,
  }),
]
const inv = {
  payMode: 'share_card',
  share: 'BHD 2.375',
  shareFils: 2375,
  coveredByBooker: false,
  clubName: 'Riffa',
  whenLabel: 'Thu 12 Nov, 19:00',
}

function setup(items = list) {
  const calls: Array<{ url: string; body: unknown }> = []
  let unread: { count: number; latest: unknown } = { count: 0, latest: null }
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string, init?: RequestInit) => {
      calls.push({ url, body: init?.body ? JSON.parse(String(init.body)) : null })
      const json = (b: unknown, status = 200) =>
        Promise.resolve(
          new Response(JSON.stringify(b), { status, headers: { 'Content-Type': 'application/json' } }),
        )
      if (url.endsWith('/auth/refresh'))
        return json({ user: { name: 'Hussain', role: 'player' }, accessToken: 't' })
      if (url.includes('unread-count')) return json(unread)
      if (url.endsWith('/accept')) return json({ id: 'b9' })
      if (url.match(/\/(decline|read|read-all)$/)) return Promise.resolve(new Response(null, { status: 204 }))
      if (url.includes('/invitations/')) return json(inv)
      return json({ items, nextCursor: null })
    }),
  )
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const router = createMemoryRouter(
    [
      {
        path: '*',
        element: (
          <>
            <UnreadToasts />
            <AlertsPage />
          </>
        ),
      },
    ],
    { initialEntries: ['/somewhere'] },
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
  return { calls, router, qc, setUnread: (u: typeof unread) => (unread = u) }
}

describe('Alerts', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('accepting a share_card invite asks how to pay; "at the club" accepts without a card', async () => {
    const user = userEvent.setup()
    const { calls } = setup()
    const card = (await screen.findByRole('heading', { name: /Ali invited you to play/ })).closest('li')!
    expect(within(card).getByText('12 min')).toBeInTheDocument()
    await user.click(within(card).getByRole('button', { name: 'Accept' }))
    const sheet = await screen.findByRole('dialog', { name: 'Your share BHD 2.375' })
    await user.click(within(sheet).getByRole('button', { name: "I'll pay at the club" }))
    expect(await screen.findByText('Added to My bookings. Your share is BHD 2.375.')).toBeInTheDocument()
    expect(calls.find((c) => c.url.endsWith('/invitations/i1/accept'))?.body).toEqual({ payNow: false })
    expect(screen.getByText('Declined · Sara can invite someone else')).toBeInTheDocument()
  })

  it('Book it now opens checkout; mark all read', async () => {
    const user = userEvent.setup()
    const { router, calls } = setup()
    await user.click(await screen.findByRole('button', { name: 'Mark all read' }))
    expect(calls.some((c) => c.url.endsWith('/notifications/read-all'))).toBe(true)
    await user.click(screen.getByRole('button', { name: 'Book it now' }))
    expect(router.state.location.pathname).toBe('/clubs/seef/book')
  })

  it('empty state', async () => {
    setup([])
    expect(await screen.findByText("You're all caught up.")).toBeInTheDocument()
  })

  it('polling toasts only news; a freed court gets Book now', async () => {
    const user = userEvent.setup()
    const { qc, setUnread, router } = setup([])
    await screen.findByText("You're all caught up.")
    await act(() => qc.refetchQueries({ queryKey: ['notifications', 'unread'] }))
    expect(screen.queryByText('A court just freed up!')).not.toBeInTheDocument() // nothing new yet
    setUnread({
      count: 1,
      latest: {
        id: 'x1',
        type: 'slot_freed',
        title: 'A court just freed up!',
        body: '',
        data: { path: '/clubs/seef/book?court=2' },
      },
    })
    await act(() => qc.refetchQueries({ queryKey: ['notifications', 'unread'] }))
    expect(await screen.findByText('A court just freed up!')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Book now' }))
    expect(router.state.location.pathname).toBe('/clubs/seef/book')
  })
})
