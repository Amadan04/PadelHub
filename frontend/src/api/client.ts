/**
 * Fetch wrapper for /api/v1 (spec/05-api.md#conventions).
 *
 * - The access token lives in memory only; the refresh token is an httpOnly cookie scoped to /api/v1/auth.
 * - Every request sends `X-Requested-With: fetch` (CSRF guard on cookie endpoints).
 * - A 401 triggers one silent refresh (single flight, shared by concurrent requests), then the request is
 *   retried once. If the refresh fails the session ends and `onSessionEnd` runs.
 * - Errors become `ApiError` with the envelope's code, message and details.
 */

export const API_BASE = '/api/v1'

export interface ErrorEnvelope {
  error: { code: string; message: string; details?: Record<string, unknown> }
}

export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly details: Record<string, unknown>

  constructor(status: number, code: string, message: string, details: Record<string, unknown> = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }

  /** Field errors from VALIDATION_ERROR: { field: message } */
  get fieldErrors(): Record<string, string> {
    const fields = (this.details.fields as Array<{ field: string; message: string }> | undefined) ?? []
    return Object.fromEntries(fields.map((f) => [f.field, f.message]))
  }
}

export const NETWORK_ERROR = 'NETWORK_ERROR'

interface SessionHooks {
  refresh: () => Promise<string | null>
  onSessionEnd: (reason: 'expired' | 'deactivated') => void
}

let accessToken: string | null = null
let hooks: SessionHooks | null = null
let refreshing: Promise<string | null> | null = null

export function setAccessToken(token: string | null): void {
  accessToken = token
}

export function getAccessToken(): string | null {
  return accessToken
}

export function configureSession(h: SessionHooks | null): void {
  hooks = h
}

function refreshOnce(): Promise<string | null> {
  if (!hooks) return Promise.resolve(null)
  if (!refreshing) {
    const h = hooks
    refreshing = h.refresh().finally(() => {
      refreshing = null
    })
  }
  return refreshing
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown
  query?: Record<string, string | number | boolean | null | undefined>
  headers?: Record<string, string>
  signal?: AbortSignal
  /** skip the 401 → refresh → retry dance (used by the auth endpoints themselves) */
  noRefresh?: boolean
  /** return the raw Response (files: .ics, .csv) */
  raw?: boolean
}

export function buildUrl(path: string, query?: RequestOptions['query']): string {
  const url = `${API_BASE}${path}`
  if (!query) return url
  const qs = new URLSearchParams()
  for (const [k, v] of Object.entries(query)) {
    if (v !== undefined && v !== null && v !== '') qs.set(k, String(v))
  }
  const s = qs.toString()
  return s ? `${url}?${s}` : url
}

async function toError(res: Response): Promise<ApiError> {
  let body: Partial<ErrorEnvelope> | null = null
  try {
    body = (await res.json()) as Partial<ErrorEnvelope>
  } catch {
    body = null
  }
  const e = body?.error
  return new ApiError(
    res.status,
    e?.code ?? `HTTP_${res.status}`,
    e?.message ?? 'Something went wrong. Try again.',
    e?.details ?? {},
  )
}

async function send(path: string, opts: RequestOptions): Promise<Response> {
  const headers: Record<string, string> = { 'X-Requested-With': 'fetch', ...opts.headers }
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json'
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`
  try {
    return await fetch(buildUrl(path, opts.query), {
      method: opts.method ?? 'GET',
      headers,
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
      credentials: 'same-origin',
      signal: opts.signal,
    })
  } catch (err) {
    if ((err as Error).name === 'AbortError') throw err
    throw new ApiError(0, NETWORK_ERROR, "Can't reach PadelHub. Check your connection and try again.")
  }
}

export async function api<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  let res = await send(path, opts)
  if (res.status === 401 && !opts.noRefresh && hooks) {
    const token = await refreshOnce()
    if (token) {
      res = await send(path, opts)
    } else {
      hooks.onSessionEnd('expired')
    }
  }
  if (!res.ok) {
    const err = await toError(res)
    if (err.code === 'ACCOUNT_DEACTIVATED') hooks?.onSessionEnd('deactivated')
    throw err
  }
  if (opts.raw) return res as unknown as T
  if (res.status === 204) return undefined as T
  return (await res.json()) as T
}

/** Random key for POST /bookings (idempotent retries). */
export function idempotencyKey(): string {
  return crypto.randomUUID()
}
