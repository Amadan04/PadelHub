import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider, useLocation } from 'react-router-dom'
import { AuthProvider } from '@/auth/AuthProvider'
import { ToastProvider } from '@/components/ui/Toast'
import { InviteClaim, SharedBooking } from './SharePages'

function Where() {
  const l = useLocation()
  return (
    <p>
      at {l.pathname + l.search} {JSON.stringify(l.state)}
    </p>
  )
}

function setup(
  path: string,
  opts: { user?: boolean; api: (url: string, init?: RequestInit) => [number, unknown] },
) {
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string, init?: RequestInit) => {
      if (url.endsWith('/auth/refresh'))
        return Promise.resolve(
          opts.user
            ? new Response(JSON.stringify({ user: { name: 'Noor', role: 'player' }, accessToken: 't' }), {
                status: 200,
              })
            : new Response(JSON.stringify({ error: { code: 'UNAUTHENTICATED', message: 'x' } }), {
                status: 401,
              }),
        )
      const [status, body] = opts.api(url, init)
      return Promise.resolve(new Response(JSON.stringify(body), { status }))
    }),
  )
  const router = createMemoryRouter(
    [
      { path: '/b/:code', element: <SharedBooking /> },
      { path: '/invite/:token', element: <InviteClaim /> },
      { path: '*', element: <Where /> },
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
  return router
}

const pub = {
  code: 'PH-3XR8',
  clubName: 'Juffair Smash Arena',
  clubSlug: 'j',
  courtNumber: 2,
  whenLabel: 'Thu 12 Nov, 19:00',
  timeLabel: '19:00–20:30',
  status: 'confirmed',
  bookingId: null,
}
const claim = {
  clubName: 'Riffa Rally House',
  courtNumber: 1,
  whenLabel: 'Fri 13 Nov, 20:30',
  timeLabel: '20:30–22:00',
  bookerName: 'Ali Hasan',
  share: 'BHD 2.375',
  email: 'new@friend.bh',
  hasAccount: false,
}

describe('Shared booking and invite claim', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('/b/{code}: guests see the ticket; players on it go to My bookings', async () => {
    setup('/b/ph-3xr8', { api: () => [200, pub] })
    expect(await screen.findByText('Juffair Smash Arena')).toBeInTheDocument()
    expect(screen.getByText('19:00–20:30')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Find your own court' })).toBeInTheDocument()
    vi.unstubAllGlobals()
  })

  it('/b/{code} for a player on the booking redirects to it', async () => {
    setup('/b/PH-3XR8', { user: true, api: () => [200, { ...pub, bookingId: 'b1' }] })
    expect(await screen.findByText(/at \/bookings\?open=b1/)).toBeInTheDocument()
  })

  it('/invite/{token}: guests create an account with the email prefilled (not in the URL)', async () => {
    const user = userEvent.setup()
    setup('/invite/tok-123456789', { api: () => [200, claim] })
    expect(await screen.findByText('Ali Hasan')).toBeInTheDocument()
    expect(screen.getByText('BHD 2.375')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Create account to accept' }))
    const where = await screen.findByText(/at \/register/)
    expect(where).toHaveTextContent('at /register?invite=tok-123456789&next=%2Falerts')
    expect(where).toHaveTextContent('"email":"new@friend.bh"')
  })

  it('/invite/{token}: a signed-in player is attached and sent to Alerts; expired links say so', async () => {
    const calls: string[] = []
    setup('/invite/tok-123456789', {
      user: true,
      api: (url, init) => {
        calls.push(`${init?.method ?? 'GET'} ${url}`)
        return init?.method === 'POST' ? [200, { invitationId: 'i1' }] : [200, claim]
      },
    })
    expect(await screen.findByText(/at \/alerts/)).toBeInTheDocument()
    expect(calls).toContain('POST /api/v1/invitations/claim')
  })

  it('expired invite', async () => {
    setup('/invite/tok-123456789', {
      api: () => [410, { error: { code: 'LINK_EXPIRED', message: 'x' } }],
    })
    expect(
      await screen.findByText('This game has already started or the invite was withdrawn.'),
    ).toBeInTheDocument()
  })
})
