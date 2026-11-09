import { api, ApiError, buildUrl, configureSession, getAccessToken, setAccessToken } from './client'

function json(status: number, body: unknown): Response {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('api client', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    configureSession(null)
    setAccessToken(null)
  })

  it('builds URLs and drops empty query values', () => {
    expect(buildUrl('/clubs', { date: '2026-11-12', gov: '', q: undefined, page: 2 })).toBe(
      '/api/v1/clubs?date=2026-11-12&page=2',
    )
  })

  it('sends the CSRF header and bearer token, and parses JSON', async () => {
    const fetchMock = vi.fn().mockResolvedValue(json(200, { ok: true }))
    vi.stubGlobal('fetch', fetchMock)
    setAccessToken('t1')
    await expect(api('/me')).resolves.toEqual({ ok: true })
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(init.headers).toMatchObject({ 'X-Requested-With': 'fetch', Authorization: 'Bearer t1' })
  })

  it('turns the error envelope into ApiError with field errors', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        json(422, {
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Some fields are invalid.',
            details: { fields: [{ field: 'email', message: 'Enter a valid email.' }] },
          },
        }),
      ),
    )
    const err = (await api('/auth/register', { method: 'POST', body: {} }).catch(
      (e: unknown) => e,
    )) as ApiError
    expect(err).toBeInstanceOf(ApiError)
    expect(err.code).toBe('VALIDATION_ERROR')
    expect(err.fieldErrors).toEqual({ email: 'Enter a valid email.' })
  })

  it('refreshes once for concurrent 401s, then retries each request', async () => {
    let token = 'old'
    const fetchMock = vi.fn((_url: string, init: RequestInit) => {
      const auth = (init.headers as Record<string, string>).Authorization
      return Promise.resolve(
        auth === 'Bearer new'
          ? json(200, { ok: true })
          : json(401, { error: { code: 'UNAUTHORIZED', message: 'x' } }),
      )
    })
    vi.stubGlobal('fetch', fetchMock)
    setAccessToken(token)
    const refresh = vi.fn(async () => {
      await new Promise((r) => setTimeout(r, 5))
      token = 'new'
      setAccessToken(token)
      return token
    })
    configureSession({ refresh, onSessionEnd: vi.fn() })
    const results = await Promise.all([api('/a'), api('/b'), api('/c')])
    expect(results).toEqual([{ ok: true }, { ok: true }, { ok: true }])
    expect(refresh).toHaveBeenCalledOnce()
    expect(getAccessToken()).toBe('new')
  })

  it('ends the session when refresh fails or the account is deactivated', async () => {
    const onSessionEnd = vi.fn()
    configureSession({ refresh: async () => null, onSessionEnd })
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(json(401, { error: { code: 'UNAUTHORIZED', message: 'x' } })),
    )
    await expect(api('/me')).rejects.toMatchObject({ status: 401 })
    expect(onSessionEnd).toHaveBeenCalledWith('expired')

    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(json(403, { error: { code: 'ACCOUNT_DEACTIVATED', message: 'Deactivated.' } })),
    )
    await expect(api('/me')).rejects.toMatchObject({ code: 'ACCOUNT_DEACTIVATED' })
    expect(onSessionEnd).toHaveBeenCalledWith('deactivated')
  })

  it('reports network failures as NETWORK_ERROR', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    await expect(api('/clubs')).rejects.toMatchObject({ code: 'NETWORK_ERROR', status: 0 })
  })

  it('returns undefined for 204', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 204 })))
    await expect(api('/auth/logout', { method: 'POST' })).resolves.toBeUndefined()
  })
})
