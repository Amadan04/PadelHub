import type { Role } from '@/api/types'

export interface NavTab {
  label: string
  to: string
  /** active when the path starts with any of these */
  match: string[]
  badge?: 'unread'
}

/** Tabs by role (spec/06-frontend.md#app-shell). Desktop shows Alerts as a button and Me via the avatar. */
export function mobileTabs(role: Role | null): NavTab[] {
  switch (role) {
    case 'player':
      return [
        { label: 'Play', to: '/play', match: ['/play', '/clubs'] },
        { label: 'Bookings', to: '/bookings', match: ['/bookings'] },
        { label: 'Alerts', to: '/alerts', match: ['/alerts'], badge: 'unread' },
        { label: 'Me', to: '/me', match: ['/me'] },
      ]
    case 'club_manager':
      return [
        { label: 'Today', to: '/manager', match: ['/manager$', '/manager/bookings'] },
        { label: 'Reports', to: '/manager/reports', match: ['/manager/reports'] },
        { label: 'Club', to: '/manager/club', match: ['/manager/club'] },
        { label: 'Me', to: '/me', match: ['/me'] },
      ]
    case 'admin':
      return [
        { label: 'Clubs', to: '/admin/clubs', match: ['/admin/clubs', '/admin$'] },
        { label: 'Users', to: '/admin/users', match: ['/admin/users'] },
        { label: 'Reviews', to: '/admin/reviews', match: ['/admin/reviews'] },
        { label: 'Audit', to: '/admin/audit', match: ['/admin/audit'] },
      ]
    default:
      return [
        { label: 'Play', to: '/play', match: ['/play', '/clubs'] },
        { label: 'Log in', to: '/login', match: ['/login', '/register'] },
      ]
  }
}

export function desktopTabs(role: Role | null): NavTab[] {
  if (role === null) {
    return [
      { label: 'Play', to: '/play', match: ['/play', '/clubs'] },
      { label: 'Log in / Register', to: '/login', match: ['/login', '/register'] },
    ]
  }
  return mobileTabs(role).filter((t) => t.to !== '/me' && t.to !== '/alerts')
}

export function isActive(tab: NavTab, pathname: string): boolean {
  return tab.match.some((m) => (m.endsWith('$') ? pathname === m.slice(0, -1) : pathname.startsWith(m)))
}

/** Screens without chrome (splash, onboarding, auth). */
export function hasChrome(pathname: string): boolean {
  return !(
    pathname === '/' ||
    pathname.startsWith('/welcome') ||
    pathname.startsWith('/login') ||
    pathname.startsWith('/register') ||
    pathname.startsWith('/forgot-password') ||
    pathname.startsWith('/reset-password') ||
    pathname.startsWith('/dev/court')
  )
}
