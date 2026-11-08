import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { AuthProvider } from '@/auth/AuthProvider'
import { ToastProvider } from '@/components/ui/Toast'
import type { AdminClub, AdminUser, AuditRow, ReportedReview } from '@/features/admin/api'
import AdminPage from './AdminPage'

const club: AdminClub = {
  id: 'c1',
  name: 'Sitra Padel Yard',
  slug: 'sitra-padel-yard',
  governorate: 'Capital',
  area: 'Sitra',
  address: 'Road 1',
  status: 'pending',
  courts: 3,
  crNumber: '1234',
  contactPhone: '+97317000000',
  manager: { id: 'm1', name: 'Jaffar Ebrahim', email: 'jaffar@sitra.bh', phone: null },
  checks: { crDocument: true, phoneVerified: false },
  rejection: null,
  submittedAt: new Date().toISOString(),
  createdAt: new Date().toISOString(),
}

const users: AdminUser[] = [
  {
    id: 'me',
    name: 'Ziyad Alhajri',
    username: 'ziyad',
    email: 'ziyad@padelhub.bh',
    phone: null,
    role: 'admin',
    status: 'active',
    initials: 'ZA',
    club: null,
    createdAt: '2026-01-01T00:00:00Z',
  },
  {
    id: 'u2',
    name: 'Ali Hasan',
    username: 'ali',
    email: 'ali@padelhub.bh',
    phone: null,
    role: 'player',
    status: 'active',
    initials: 'AH',
    club: null,
    createdAt: '2026-01-01T00:00:00Z',
  },
]

const review: ReportedReview = {
  id: 'r1',
  club: { name: 'Juffair Smash Arena', slug: 'juffair' },
  author: 'Omar S.',
  rating: 1,
  comment: 'Rude words here',
  reportCount: 2,
  topReason: 'offensive',
  topReasonLabel: 'offensive language',
  reasons: { offensive: 2 },
  notes: [],
  createdAt: '2026-11-01T00:00:00Z',
}

const audit: AuditRow = {
  id: 'a1',
  time: '2026-11-08T07:12:00Z',
  actor: { id: 'me', name: 'Ziyad Alhajri', role: 'admin' },
  action: 'club.approve',
  collection: 'clubs',
  documentId: 'c9',
  summary: 'Riffa Rally House',
  before: { status: 'pending' },
  after: { status: 'approved' },
  ip: '127.0.0.1',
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
      const json = (b: unknown) =>
        Promise.resolve(
          new Response(JSON.stringify(b), { status: 200, headers: { 'Content-Type': 'application/json' } }),
        )
      if (url.endsWith('/auth/refresh'))
        return json({ user: { id: 'me', name: 'Ziyad', role: 'admin' }, accessToken: 't' })
      if (url.includes('/admin/overview')) return json({ clubsLive: 14, pending: 1, reportedReviews: 1 })
      if (url.match(/\/admin\/clubs\/c1\/(approve|reject)/)) return json({ ...club, status: 'approved' })
      if (url.includes('/admin/clubs')) return json({ items: [club], nextCursor: null })
      if (url.match(/\/admin\/users\/u2/)) {
        const body = JSON.parse(String(init?.body))
        return json({ ...users[1], ...body, club: null, bookingsCancelled: 1 })
      }
      if (url.includes('/admin/users')) return json({ items: users, nextCursor: null })
      if (url.match(/\/admin\/reviews\/r1\//)) return json({ id: 'r1' })
      if (url.includes('/admin/reviews')) return json({ items: [review], nextCursor: null })
      if (url.includes('/admin/audit')) return json({ items: [audit], nextCursor: null })
      return json({})
    }),
  )
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const router = createMemoryRouter(
    [
      { path: '/admin', element: <AdminPage /> },
      { path: '/admin/:tab', element: <AdminPage /> },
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

describe('Admin console', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('/admin goes to pending clubs; approve tells who was notified', async () => {
    const user = userEvent.setup()
    const { router } = setup('/admin')
    expect(await screen.findByText('PadelHub operator · 14 clubs live')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/admin/clubs')
    const card = await screen.findByRole('article', { name: 'Sitra Padel Yard' })
    expect(within(card).getByText('Capital · 3 courts · manager Jaffar Ebrahim')).toBeInTheDocument()
    expect(within(card).getByText(/Phone verified ✗/)).toBeInTheDocument()
    await user.click(within(card).getByRole('button', { name: 'Approve' }))
    expect(
      await screen.findByText('Sitra Padel Yard is live. Jaffar Ebrahim has been notified.'),
    ).toBeInTheDocument()
  })

  it('reject needs a reason, and a note for Other', async () => {
    const user = userEvent.setup()
    const { calls } = setup('/admin/clubs')
    const card = await screen.findByRole('article', { name: 'Sitra Padel Yard' })
    await user.click(within(card).getByRole('button', { name: 'Reject' }))
    const sheet = await screen.findByRole('dialog', { name: 'Reject Sitra Padel Yard?' })
    const submit = within(sheet).getByRole('button', { name: 'Reject with reason' })
    expect(submit).toBeDisabled()
    await user.click(within(sheet).getByRole('radio', { name: 'Other' }))
    expect(submit).toBeDisabled()
    await user.type(within(sheet).getByLabelText('Note (required)'), 'No photos of the courts')
    await user.click(submit)
    expect(await screen.findByText(/was sent back/)).toBeInTheDocument()
    expect(calls.find((c) => c.url.endsWith('/reject'))?.body).toEqual({
      reasonCode: 'other',
      note: 'No photos of the courts',
    })
  })

  it('users: role change sheet and deactivate confirm; you cannot change yourself', async () => {
    const user = userEvent.setup()
    const { calls } = setup('/admin/users')
    expect(await screen.findByRole('button', { name: /Change role for Ziyad Alhajri/ })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Role: Player. Change role for Ali Hasan' }))
    const sheet = await screen.findByRole('dialog', { name: 'Ali Hasan' })
    await user.click(within(sheet).getByRole('radio', { name: 'Administrator' }))
    await user.click(within(sheet).getByRole('button', { name: 'Save role' }))
    expect(await screen.findByText("Ali Hasan: Administrator. They'll log in again.")).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Active. Deactivate Ali Hasan' }))
    const confirm = await screen.findByRole('dialog', { name: 'Deactivate Ali Hasan?' })
    await user.click(within(confirm).getByRole('button', { name: 'Deactivate' }))
    expect(await screen.findByText(/1 upcoming booking cancelled and refunded/)).toBeInTheDocument()
    const patches = calls.filter((c) => c.method === 'PATCH').map((c) => c.body)
    expect(patches).toEqual([{ role: 'admin', clubId: null }, { status: 'deactivated' }])
  })

  it('reviews: offensive comments are hidden until shown; remove', async () => {
    const user = userEvent.setup()
    setup('/admin/reviews')
    const card = await screen.findByRole('article', { name: 'Review of Juffair Smash Arena by Omar S.' })
    expect(within(card).getByText('Reported · offensive language')).toBeInTheDocument()
    expect(within(card).queryByText(/Rude words/)).not.toBeInTheDocument()
    await user.click(within(card).getByRole('button', { name: /Show comment/ }))
    expect(within(card).getByText(/Rude words here/)).toBeInTheDocument()
    await user.click(within(card).getByRole('button', { name: 'Remove review' }))
    expect(await screen.findByText('Review removed. Omar S. has been told.')).toBeInTheDocument()
  })

  it('audit: filters go to the URL; a row opens before/after', async () => {
    const user = userEvent.setup()
    const { router, calls } = setup('/admin/audit')
    await screen.findByRole('button', { name: /club\.approve · Riffa Rally House/ })
    await user.selectOptions(screen.getByLabelText('Collection'), 'clubs')
    expect(router.state.location.search).toBe('?collection=clubs')
    expect(calls.some((c) => c.url.includes('collection=clubs'))).toBe(true)
    await user.click(await screen.findByRole('button', { name: /club\.approve · Riffa Rally House/ }))
    const sheet = await screen.findByRole('dialog', { name: 'club.approve' })
    expect(within(sheet).getByText(/"status": "approved"/)).toBeInTheDocument()
  })
})
