import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { api } from '@/api/client'

export type ClubStatus = 'pending' | 'approved' | 'rejected' | 'suspended'
export type Role = 'player' | 'club_manager' | 'admin'

export interface Page<T> {
  items: T[]
  nextCursor: string | null
}

export interface AdminClub {
  id: string
  name: string
  slug: string
  governorate: string
  area: string
  address: string
  status: ClubStatus
  courts: number
  crNumber: string | null
  contactPhone: string | null
  manager: { id: string; name: string; email: string; phone: string | null } | null
  checks: { crDocument: boolean; phoneVerified: boolean }
  rejection: { reasonCode: string; note: string | null } | null
  submittedAt: string
  createdAt: string
}

export interface AdminUser {
  id: string
  name: string
  username: string
  email: string
  phone: string | null
  role: Role
  status: 'active' | 'deactivated'
  initials: string
  club: { id: string; name: string } | null
  createdAt: string
}

export interface ReportedReview {
  id: string
  club: { name: string; slug: string }
  author: string
  rating: number
  comment: string
  reportCount: number
  topReason: string
  topReasonLabel: string
  reasons: Record<string, number>
  notes: string[]
  createdAt: string
}

export interface AuditRow {
  id: string
  time: string | null
  actor: { id: string; name: string; role: string | null }
  action: string
  collection: string | null
  documentId: string | null
  summary: string | null
  before: Record<string, unknown> | null
  after: Record<string, unknown> | null
  ip: string | null
}

export const REJECT_REASONS = [
  { code: 'missing_cr', label: 'Missing CR document' },
  { code: 'address_unclear', label: 'Address or location unclear' },
  { code: 'duplicate', label: 'Duplicate of an existing club' },
  { code: 'other', label: 'Other' },
] as const

export const ROLE_LABEL: Record<Role, string> = {
  player: 'Player',
  club_manager: 'Club manager',
  admin: 'Administrator',
}

export function useOverview() {
  return useQuery({
    queryKey: ['admin', 'overview'],
    queryFn: ({ signal }) =>
      api<{ clubsLive: number; pending: number; reportedReviews: number }>('/admin/overview', { signal }),
  })
}

function usePaged<T>(key: unknown[], path: string, query: Record<string, string | undefined>) {
  return useInfiniteQuery({
    queryKey: ['admin', ...key, query],
    queryFn: ({ signal, pageParam }) =>
      api<Page<T>>(path, { signal, query: { ...query, cursor: pageParam ?? undefined } }),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
  })
}

export const useAdminClubs = (status: string | undefined, q?: string) =>
  usePaged<AdminClub>(['clubs'], '/admin/clubs', { status, q })
export const useAdminUsers = (q: string | undefined, role: string | undefined, status: string | undefined) =>
  usePaged<AdminUser>(['users'], '/admin/users', { q, role, status })
export const useReportedReviews = () => usePaged<ReportedReview>(['reviews'], '/admin/reviews', {})
export const useAudit = (filters: Record<string, string | undefined>) =>
  usePaged<AuditRow>(['audit'], '/admin/audit', filters)

export const adminActions = {
  approve: (id: string) => api<AdminClub>(`/admin/clubs/${id}/approve`, { method: 'POST' }),
  reject: (id: string, reasonCode: string, note?: string) =>
    api<AdminClub>(`/admin/clubs/${id}/reject`, { method: 'POST', body: { reasonCode, note: note || null } }),
  suspend: (id: string, reason: string) =>
    api<AdminClub>(`/admin/clubs/${id}/suspend`, { method: 'POST', body: { reason } }),
  reinstate: (id: string) => api<AdminClub>(`/admin/clubs/${id}/reinstate`, { method: 'POST' }),
  patchUser: (id: string, body: { role?: Role; clubId?: string | null; status?: 'active' | 'deactivated' }) =>
    api<AdminUser & { bookingsCancelled: number }>(`/admin/users/${id}`, { method: 'PATCH', body }),
  removeReview: (id: string) => api(`/admin/reviews/${id}/remove`, { method: 'POST' }),
  keepReview: (id: string) => api(`/admin/reviews/${id}/keep`, { method: 'POST' }),
}
