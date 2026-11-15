import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { User } from '@/api/types'
import { AuthProvider } from './AuthProvider'
import { homeFor, useAuth } from './context'

const hussain: User = {
  id: 'u1',
  name: 'Hussain Humood',
  username: 'hussain',
  email: 'hussain@padelhub.bh',
  phone: '+97336000000',
  role: 'player',
  status: 'active',
  emailVerified: true,
  clubId: null,
  club: null,
  initials: 'HH',
  prefs: { emailNotifications: true, reduceMotion: null },
}

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

function Probe() {
  const { status, user, login, logout } = useAuth()
  return (
    <div>
      <p>status: {status}</p>
      <p>user: {user?.name ?? '-'}</p>
      <button onClick={() => void login('hussain@padelhub.bh', 'PadelHub2026')}>login</button>
      <button onClick={() => void logout()}>logout</button>
    </div>
  )
}

function renderAuth() {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <AuthProvider>
        <Probe />
      </AuthProvider>
    </QueryClientProvider>,
  )
}

describe('AuthProvider', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('restores the session from the refresh cookie on start', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(json(200, { user: hussain, accessToken: 'a' })))
    renderAuth()
    expect(await screen.findByText('status: authed')).toBeInTheDocument()
    expect(screen.getByText('user: Hussain Humood')).toBeInTheDocument()
  })

  it('is a guest when the refresh answers 204 (no cookie sent)', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 204 })))
    renderAuth()
    expect(await screen.findByText('status: guest')).toBeInTheDocument()
    expect(screen.getByText('user: -')).toBeInTheDocument()
  })

  it('is a guest without a session, logs in and out', async () => {
    const fetchMock = vi.fn((url: string) => {
      if (url.endsWith('/auth/refresh'))
        return Promise.resolve(json(401, { error: { code: 'UNAUTHORIZED', message: 'x' } }))
      if (url.endsWith('/auth/login')) return Promise.resolve(json(200, { user: hussain, accessToken: 'a' }))
      return Promise.resolve(new Response(null, { status: 204 }))
    })
    vi.stubGlobal('fetch', fetchMock)
    renderAuth()
    expect(await screen.findByText('status: guest')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'login' }))
    expect(await screen.findByText('user: Hussain Humood')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'logout' }))
    expect(await screen.findByText('status: guest')).toBeInTheDocument()
  })

  it('sends each role to its home', () => {
    expect(homeFor('player')).toBe('/play')
    expect(homeFor('club_manager')).toBe('/manager')
    expect(homeFor('admin')).toBe('/admin')
    expect(homeFor(undefined)).toBe('/play')
  })
})
