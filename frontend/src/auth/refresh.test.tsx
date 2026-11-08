import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { StrictMode } from 'react'
import { AuthProvider } from './AuthProvider'
import { useAuth } from './context'

function Who() {
  const { status, user } = useAuth()
  return <p>{status === 'loading' ? 'loading' : (user?.name ?? 'guest')}</p>
}

describe('AuthProvider start-up refresh', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('sends one refresh even when StrictMode runs the effect twice (rotating tokens)', async () => {
    let calls = 0
    vi.stubGlobal(
      'fetch',
      vi.fn(() => {
        calls += 1
        // a rotated refresh token is single-use: only the first call succeeds
        return Promise.resolve(
          calls === 1
            ? new Response(JSON.stringify({ user: { name: 'Hussain' }, accessToken: 't' }), { status: 200 })
            : new Response(JSON.stringify({ error: { code: 'UNAUTHENTICATED', message: 'x' } }), {
                status: 401,
              }),
        )
      }),
    )
    render(
      <StrictMode>
        <QueryClientProvider client={new QueryClient()}>
          <AuthProvider>
            <Who />
          </AuthProvider>
        </QueryClientProvider>
      </StrictMode>,
    )
    expect(await screen.findByText('Hussain')).toBeInTheDocument()
    await new Promise((r) => setTimeout(r, 50))
    expect(screen.getByText('Hussain')).toBeInTheDocument()
    expect(calls).toBe(1)
  })
})
