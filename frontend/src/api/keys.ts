/** TanStack Query keys (spec/06-frontend.md#data-fetching). Invalidate by prefix. */
export const qk = {
  me: ['me'] as const,
  clubs: (filters: Record<string, unknown>) => ['clubs', filters] as const,
  club: (slug: string) => ['club', slug] as const,
  availability: (slug: string, date: string) => ['availability', slug, date] as const,
  availabilityAll: ['availability'] as const,
  bookings: (scope: 'upcoming' | 'past') => ['bookings', scope] as const,
  bookingsAll: ['bookings'] as const,
  booking: (id: string) => ['booking', id] as const,
  unread: ['notifications', 'unread'] as const,
  notifications: ['notifications'] as const,
  waitlist: ['waitlist'] as const,
  managerClub: ['manager', 'club'] as const,
  managerToday: (date: string) => ['manager', 'today', date] as const,
  managerReports: (from: string, to: string) => ['manager', 'reports', from, to] as const,
  admin: (tab: string) => ['admin', tab] as const,
}

/** Refresh intervals (ms) */
export const REFRESH = {
  availability: 15_000,
  unread: 30_000,
  clubs: 30_000,
  managerToday: 30_000,
}
