import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { AuthProvider } from '@/auth/AuthProvider'
import { ToastProvider } from '@/components/ui/Toast'
import { ForgotPassword } from './AccountLinks'
import AuthPage from './AuthPage'

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

function renderAt(path: string, fetchImpl: (url: string, init: RequestInit) => Promise<Response>) {
  vi.stubGlobal('fetch', vi.fn(fetchImpl))
  const router = createMemoryRouter(
    [
      { path: '/login', element: <AuthPage /> },
      { path: '/register', element: <AuthPage /> },
      { path: '/forgot-password', element: <ForgotPassword /> },
      { path: '/play', element: <h1>Find a court</h1> },
      { path: '/manager', element: <h1>Today</h1> },
    ],
    { initialEntries: [path] },
  )
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <ToastProvider>
        <AuthProvider>
          <RouterProvider router={router} />
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>,
  )
}

const unauth = () => Promise.resolve(json(401, { error: { code: 'UNAUTHORIZED', message: 'x' } }))

describe('auth screens', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('log in: validates, shows the lockout time in Bahrain, then succeeds to ?next', async () => {
    const user = userEvent.setup()
    let attempt = 0
    renderAt('/login?next=/play', (url) => {
      if (url.endsWith('/auth/refresh')) return unauth()
      attempt += 1
      if (attempt === 1) {
        return Promise.resolve(
          json(423, {
            error: { code: 'ACCOUNT_LOCKED', message: 'x', details: { until: '2026-11-12T18:14:00+00:00' } },
          }),
        )
      }
      return Promise.resolve(
        json(200, {
          accessToken: 't',
          user: { id: 'u', name: 'Hussain Humood', role: 'player', initials: 'HH', prefs: {} },
        }),
      )
    })
    await user.click(await screen.findByRole('button', { name: 'Log in' }))
    expect(await screen.findByText('Enter your email or username.')).toBeInTheDocument()
    await user.type(screen.getByLabelText('Email or username'), 'hussain@padelhub.bh')
    await user.type(screen.getByLabelText('Password'), 'wrong-pass')
    await user.click(screen.getByRole('button', { name: 'Log in' }))
    expect(await screen.findByText('Too many attempts. Try again at 21:14.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Log in' }))
    expect(await screen.findByRole('heading', { name: 'Find a court' })).toBeInTheDocument()
  })

  it('register: manager needs club details; duplicate email offers to log in', async () => {
    const user = userEvent.setup()
    let body: Record<string, unknown> = {}
    renderAt('/register', (url, init) => {
      if (url.endsWith('/auth/refresh')) return unauth()
      body = JSON.parse(String(init.body)) as Record<string, unknown>
      return Promise.resolve(
        json(409, {
          error: {
            code: 'DUPLICATE',
            message: 'That email is already registered.',
            details: { field: 'email' },
          },
        }),
      )
    })
    await user.click(await screen.findByText('Club manager'))
    await user.type(screen.getByLabelText('Full name'), 'Mariam Juma')
    await user.type(screen.getByLabelText('Username'), 'mariam.j')
    await user.type(screen.getByLabelText('Email'), 'mariam@saarpadel.bh')
    await user.type(screen.getByLabelText('Mobile number'), '33124471')
    await user.type(screen.getByLabelText('Password'), 'CourtTime26')
    await user.click(screen.getByRole('checkbox'))
    await user.click(screen.getByRole('button', { name: 'Create account' }))
    expect(await screen.findByText("Enter your club's name.")).toBeInTheDocument()
    expect(screen.getByText('Enter the CR number.')).toBeInTheDocument()
    expect(screen.getByText('Pick a governorate.')).toBeInTheDocument()

    await user.type(screen.getByLabelText('Club name'), 'Saar Padel Club')
    await user.selectOptions(screen.getByLabelText('Governorate'), 'Northern')
    await user.type(screen.getByLabelText('Area'), 'Saar')
    await user.type(screen.getByLabelText('Address'), 'Road 2000')
    await user.type(screen.getByLabelText('CR number'), '150000-1')
    await user.type(screen.getByLabelText('Club phone'), '17700000')
    await user.click(screen.getByRole('button', { name: 'Create account' }))
    expect(await screen.findByRole('link', { name: 'Log in instead?' })).toBeInTheDocument()
    expect(body).toMatchObject({
      role: 'club_manager',
      phone: '+97333124471',
      club: { name: 'Saar Padel Club', governorate: 'Northern', contactPhone: '+97317700000' },
    })
  })

  it('forgot password always shows the same answer', async () => {
    const user = userEvent.setup()
    renderAt('/forgot-password', (url) =>
      url.endsWith('/auth/refresh') ? unauth() : Promise.resolve(new Response(null, { status: 204 })),
    )
    await user.type(await screen.findByLabelText('Email'), 'nobody@example.com')
    await user.click(screen.getByRole('button', { name: 'Send link' }))
    expect(await screen.findByText('If that email has an account, a link is on its way.')).toBeInTheDocument()
  })
})
