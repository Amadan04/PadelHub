import { useIsPresent } from 'framer-motion'
import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import type { Role } from '@/api/types'
import { homeFor, useAuth } from '@/auth/context'

function Loading() {
  return (
    <div className="page grid flex-1 place-items-center" role="status" aria-live="polite">
      <span className="eyebrow text-muted">Loading…</span>
    </div>
  )
}

/**
 * UX-only guard (the API enforces RBAC). Guests go to /login with a return path; logged-in users with the
 * wrong role go to their own home.
 */
export function RequireRole({ roles, children }: { roles?: Role[]; children: ReactNode }) {
  const { status, user } = useAuth()
  const location = useLocation()
  // While a page animates out it still reads the *new* location; redirecting from there again would loop
  // (/login?next=/login?next=…). Only the page that is present decides.
  const present = useIsPresent()
  if (status === 'loading') return <Loading />
  if (!user) {
    if (!present) return null
    const next = encodeURIComponent(location.pathname + location.search)
    return <Navigate to={`/login?next=${next}`} replace state={{ t: 'zoom' }} />
  }
  if (roles && !roles.includes(user.role)) return <Navigate to={homeFor(user.role)} replace />
  return <>{children}</>
}

/** Login/register: logged-in users skip to their home (or `next`). */
export function GuestOnly({ children }: { children: ReactNode }) {
  const { status, user } = useAuth()
  const location = useLocation()
  const present = useIsPresent()
  if (status === 'loading') return <Loading />
  if (user) {
    if (!present) return <>{children}</>
    const next = new URLSearchParams(location.search).get('next')
    const safe = next && next.startsWith('/') && !next.startsWith('//') ? next : homeFor(user.role)
    return <Navigate to={safe} replace />
  }
  return <>{children}</>
}
