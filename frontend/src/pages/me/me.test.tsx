import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import type { User } from '@/api/types'
import { AuthProvider } from '@/auth/AuthProvider'
import { ToastProvider } from '@/components/ui/Toast'
import MePage from './MePage'

const me: User = {
  id: 'u1',
  name: 'Hussain Humood',
  username: 'hussain',
  email: 'hussain@padelhub.bh',
  phone: '+97333124471',
  role: 'player',
  status: 'active',
  emailVerified: true,
  clubId: null,
  club: null,
  initials: 'HH',
  prefs: { emailNotifications: true, reduceMotion: null },
}

function setup(reply: (url: string, body: Record<string, unknown>) => [number, unknown]) {
  const calls: Array<{ url: string; body: unknown }> = []
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string, init?: RequestInit) => {
      const body = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : {}
      calls.push({ url, body })
      if (url.endsWith('/auth/refresh'))
        return Promise.resolve(new Response(JSON.stringify({ user: me, accessToken: 't' }), { status: 200 }))
      const [status, out] = reply(url, body)
      return Promise.resolve(new Response(JSON.stringify(out), { status }))
    }),
  )
  const router = createMemoryRouter([{ path: '/me', element: <MePage /> }], { initialEntries: ['/me'] })
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ToastProvider>
        <AuthProvider>
          <RouterProvider router={router} />
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>,
  )
  return calls
}

describe('Me', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('Reduce motion saves the preference and turns on reduced motion', async () => {
    const user = userEvent.setup()
    const calls = setup((url, body) =>
      url.endsWith('/preferences') ? [200, { ...me, prefs: { ...me.prefs, ...body } }] : [200, me],
    )
    const sw = await screen.findByRole('switch', { name: 'Reduce motion' })
    await user.click(sw)
    expect(await screen.findByRole('switch', { name: 'Reduce motion' })).toHaveAttribute(
      'aria-checked',
      'true',
    )
    expect(calls.find((c) => c.url.endsWith('/me/preferences'))?.body).toEqual({ reduceMotion: true })
  })

  it('shows the profile, toggles email notifications and saves the profile', async () => {
    const user = userEvent.setup()
    const calls = setup((url, body) =>
      url.endsWith('/preferences')
        ? [200, { ...me, prefs: { ...me.prefs, ...body } }]
        : [200, { ...me, ...body }],
    )
    expect(await screen.findByRole('heading', { name: 'Hussain Humood' })).toBeInTheDocument()
    expect(screen.getByText('hussain@padelhub.bh · +973 3312 4471')).toBeInTheDocument()
    const email = screen.getByRole('switch', { name: 'Email notifications' })
    expect(email).toHaveAttribute('aria-checked', 'true')
    await user.click(email)
    expect(await screen.findByRole('switch', { name: 'Email notifications' })).toHaveAttribute(
      'aria-checked',
      'false',
    )

    const profile = screen.getByRole('region', { name: 'Profile' })
    await user.clear(within(profile).getByLabelText('Full name'))
    await user.type(within(profile).getByLabelText('Full name'), 'Hussain Ali')
    await user.click(within(profile).getByRole('button', { name: 'Save' }))
    expect(await screen.findByText('Profile saved.')).toBeInTheDocument()
    expect(calls.find((c) => c.url.endsWith('/api/v1/me'))?.body).toEqual({
      name: 'Hussain Ali',
      username: 'hussain',
      phone: '+97333124471',
    })
  })

  it('a taken username shows on the field; a wrong current password on its field', async () => {
    const user = userEvent.setup()
    setup((url) =>
      url.endsWith('/password')
        ? [
            400,
            {
              error: {
                code: 'INVALID_CREDENTIALS',
                message: 'x',
                details: {
                  fields: [{ field: 'currentPassword', message: "That's not your current password." }],
                },
              },
            },
          ]
        : [
            409,
            {
              error: {
                code: 'DUPLICATE',
                message: 'That username is taken. Try another one.',
                details: { field: 'username' },
              },
            },
          ],
    )
    const profile = await screen.findByRole('region', { name: 'Profile' })
    await user.type(within(profile).getByLabelText('Username'), '2')
    await user.click(within(profile).getByRole('button', { name: 'Save' }))
    expect(await within(profile).findByText('That username is taken. Try another one.')).toBeInTheDocument()

    const pw = screen.getByRole('region', { name: 'Password' })
    await user.type(within(pw).getByLabelText('Current password'), 'nope')
    await user.type(within(pw).getByLabelText('New password'), 'new-court-time-91')
    await user.click(within(pw).getByRole('button', { name: 'Change password' }))
    expect(await within(pw).findByText("That's not your current password.")).toBeInTheDocument()
  })
})

describe('Delete account', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('upcoming bookings block it with a link to My bookings', async () => {
    const user = userEvent.setup()
    const calls = setup(() => [
      409,
      {
        error: {
          code: 'HAS_UPCOMING_BOOKINGS',
          message: 'Cancel your 2 upcoming bookings first.',
          details: { count: 2 },
        },
      },
    ])
    await user.click(await screen.findByRole('button', { name: 'Delete my account' }))
    const sheet = await screen.findByRole('dialog', { name: 'Delete your account?' })
    await user.type(within(sheet).getByLabelText('Your password'), 'court-time-90')
    await user.click(within(sheet).getByRole('button', { name: 'Delete my account' }))
    const alert = await within(sheet).findByRole('alert')
    expect(alert).toHaveTextContent('Cancel your 2 upcoming bookings first.')
    expect(within(alert).getByRole('link', { name: 'Go to My bookings' })).toHaveAttribute(
      'href',
      '/bookings',
    )
    expect(calls.find((c) => c.url.endsWith('/api/v1/me'))?.body).toEqual({ password: 'court-time-90' })
  })
})
