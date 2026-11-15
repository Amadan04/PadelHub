import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { api, configureSession, setAccessToken } from '@/api/client'
import type { AuthResponse, RegisterBody, User } from '@/api/types'
import { AuthCtx, type AuthState } from './context'

/**
 * Session state. On start it tries a silent refresh (the httpOnly cookie), so a reload keeps you logged in
 * without storing tokens in localStorage. The API client calls back here when a refresh fails or the account
 * was deactivated.
 */
export function AuthProvider({
  children,
  onSessionEnd,
}: {
  children: ReactNode
  onSessionEnd?: (reason: 'expired' | 'deactivated') => void
}) {
  const qc = useQueryClient()
  const [user, setUser] = useState<User | null>(null)
  const [status, setStatus] = useState<AuthState['status']>('loading')
  const endRef = useRef(onSessionEnd)
  endRef.current = onSessionEnd

  const apply = useCallback((r: AuthResponse | null) => {
    setAccessToken(r?.accessToken ?? null)
    setUser(r?.user ?? null)
    setStatus(r ? 'authed' : 'guest')
  }, [])

  // Single flight: refresh tokens rotate, so a second refresh sent with the same cookie (StrictMode's double
  // effect, the start-up refresh racing a 401 retry) would be refused and log the user out.
  const inflight = useRef<Promise<string | null> | null>(null)
  const refresh = useCallback((): Promise<string | null> => {
    // 204 (undefined) = no refresh cookie: a guest, without a 401 in the console on every public page
    inflight.current ??= api<AuthResponse | undefined>('/auth/refresh', { method: 'POST', noRefresh: true })
      .then(
        (r) => {
          apply(r ?? null)
          return r?.accessToken ?? null
        },
        () => {
          apply(null)
          return null
        },
      )
      .finally(() => {
        inflight.current = null
      })
    return inflight.current
  }, [apply])

  useEffect(() => {
    configureSession({
      refresh,
      onSessionEnd: (reason) => {
        apply(null)
        qc.clear()
        endRef.current?.(reason)
      },
    })
    void refresh()
    return () => configureSession(null)
  }, [refresh, apply, qc])

  const login = useCallback(
    async (identifier: string, password: string) => {
      const r = await api<AuthResponse>('/auth/login', {
        method: 'POST',
        body: { identifier, password },
        noRefresh: true,
      })
      qc.clear()
      apply(r)
      return r.user
    },
    [apply, qc],
  )

  const register = useCallback(
    async (body: RegisterBody) => {
      const r = await api<AuthResponse>('/auth/register', { method: 'POST', body, noRefresh: true })
      qc.clear()
      apply(r)
      return r.user
    },
    [apply, qc],
  )

  const logout = useCallback(async () => {
    try {
      await api<void>('/auth/logout', { method: 'POST', noRefresh: true })
    } finally {
      apply(null)
      qc.clear()
    }
  }, [apply, qc])

  const value = useMemo<AuthState>(
    () => ({ user, status, login, register, logout, setUser, refresh }),
    [user, status, login, register, logout, refresh],
  )
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>
}
