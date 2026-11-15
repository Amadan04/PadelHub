import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import type { User } from '@/api/types'
import { AuthProvider } from '@/auth/AuthProvider'
import { ToastProvider } from '@/components/ui/Toast'
import { setViewport } from '@/test/setup'
import { routes } from './router'
import { mobileTabs, isActive } from './shell/nav'

const player: User = {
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
  prefs: { emailNotifications: true, reduceMotion: true },
}

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

function mockApi(user: User | null, unread = 0) {
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string) => {
      if (url.endsWith('/auth/refresh')) {
        return Promise.resolve(
          user
            ? json(200, { user, accessToken: 't' })
            : json(401, { error: { code: 'UNAUTHORIZED', message: 'x' } }),
        )
      }
      if (url.includes('/notifications/unread-count'))
        return Promise.resolve(json(200, { count: unread, latest: null }))
      return Promise.resolve(json(404, { error: { code: 'NOT_FOUND', message: 'x' } }))
    }),
  )
}

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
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

describe('App shell', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    setViewport(390)
  })

  it('mobile: bottom tabs for a player with the unread badge, skip link first', async () => {
    mockApi(player, 3)
    renderAt('/play')
    const nav = await screen.findByRole('navigation', { name: 'Main' })
    expect(within(nav).getByRole('link', { name: 'Play' })).toHaveAttribute('aria-current', 'page')
    expect(await within(nav).findByRole('link', { name: 'Alerts, 3 unread' })).toBeInTheDocument()
    expect(within(nav).getByRole('link', { name: 'Me' })).toBeInTheDocument()
    expect(screen.getAllByRole('link')[0]).toHaveTextContent('Skip to content')
    expect(screen.getByRole('main')).toHaveAttribute('id', 'content')
  })

  it('desktop: top nav with Alerts button and the avatar', async () => {
    setViewport(1280)
    mockApi(player, 2)
    renderAt('/bookings')
    expect(await screen.findByRole('link', { name: /^Hussain Humood.*, account$/ })).toBeInTheDocument()
    const nav = screen.getByRole('navigation', { name: 'Main' })
    expect(within(nav).getByRole('link', { name: 'Bookings' })).toHaveAttribute('aria-current', 'page')
    expect(within(nav).queryByRole('link', { name: 'Me' })).not.toBeInTheDocument()
    expect(await screen.findByRole('link', { name: 'Alerts, 2 unread' })).toBeInTheDocument()
  })

  it('guests are sent to log in from player pages, with a return path', async () => {
    mockApi(null)
    const router = renderAt('/bookings')
    expect(
      await screen.findByRole('heading', { name: 'Ahlan! Welcome back.' }, { timeout: 15_000 }),
    ).toBeInTheDocument()
    // the exiting page must not redirect again from the new location (/login?next=/login?next=…)
    await new Promise((r) => setTimeout(r, 800))
    expect(router.state.location.pathname + router.state.location.search).toBe('/login?next=%2Fbookings')
  }, 25_000)

  it('players are kept out of manager pages', async () => {
    mockApi(player)
    renderAt('/manager')
    expect(await screen.findByRole('heading', { name: 'Find a court' })).toBeInTheDocument()
  })

  it('unknown routes show the 404 panel', async () => {
    mockApi(null)
    renderAt('/nope')
    expect(await screen.findByRole('heading', { name: 'Out of bounds.' })).toBeInTheDocument()
    expect(document.title).toBe('Not found · PadelHub')
  })

  it('splash and auth screens have no chrome', async () => {
    mockApi(null)
    renderAt('/login')
    await screen.findByRole('heading', { name: 'Ahlan! Welcome back.' }, { timeout: 15_000 })
    expect(screen.queryByRole('navigation', { name: 'Main' })).not.toBeInTheDocument()
  })

  it('tab matching', () => {
    const [today] = mobileTabs('club_manager')
    expect(isActive(today!, '/manager')).toBe(true)
    expect(isActive(today!, '/manager/reports')).toBe(false)
  })
})
