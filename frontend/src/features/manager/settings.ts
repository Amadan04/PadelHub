import { useQuery } from '@tanstack/react-query'
import { api } from '@/api/client'
import { qk } from '@/api/keys'

export interface Band {
  days: number[]
  from: string
  price: string
}

export interface DayEntry {
  day: number
  closed: boolean
  open?: string | null
  close?: string | null
  firstSlot?: string | null
}

export interface Special {
  id: string
  label: string
  fromDate: string
  toDate: string
  closed: boolean
  open?: string | null
  close?: string | null
  firstSlot?: string | null
  priceBands: Band[] | null
}

export interface Block {
  id: string
  from: string
  to: string
  reason: string
}

export interface CourtSettings {
  id: string
  number: number
  name: string
  type: 'indoor' | 'outdoor'
  surface: string
  isActive: boolean
  priceBands: Band[] | null
  blocks: Block[]
  version: number
}

export interface ClubSettings {
  id: string
  slug: string
  name: string
  governorate: 'Capital' | 'Muharraq' | 'Northern' | 'Southern'
  area: string
  address: string
  contact: { phone?: string | null; email?: string | null }
  crNumber: string | null
  amenities: string[]
  photos: Array<{ url: string; alt: string }>
  weeklySchedule: DayEntry[]
  weekPreview: Array<{ day: number; preview: string }>
  specialSchedules: Special[]
  priceBands: Band[]
  cancellationDeadlineHours: number
  bookingHorizonDays: number
  status: 'pending' | 'approved' | 'rejected' | 'suspended'
  rejection: { reasonCode: string; note: string | null } | null
  version: number
  courts: CourtSettings[]
}

/** A booking that would be affected by a schedule change or maintenance block (SCHEDULE_CONFLICT). */
export interface ConflictBooking {
  id: string
  code: string
  courtNumber: number | null
  whenLabel: string
  slotStart: string
  players: string[]
}

export const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const
export const GOVERNORATES = ['Capital', 'Muharraq', 'Northern', 'Southern'] as const
export const AMENITIES = [
  'Parking',
  'Showers',
  'Café',
  'Racket hire',
  'Pro shop',
  'Coaching',
  'Lockers',
  'Prayer room',
]

export function useClubSettings() {
  return useQuery({
    queryKey: qk.managerClub,
    queryFn: ({ signal }) => api<ClubSettings>('/manager/club', { signal }),
  })
}

type Body = Record<string, unknown>

export const settingsApi = {
  patch: (body: Body) => api<ClubSettings>('/manager/club', { method: 'PATCH', body }),
  schedule: (body: Body) => api<ClubSettings>('/manager/club/schedule', { method: 'PUT', body }),
  pricing: (body: Body) => api<ClubSettings>('/manager/club/pricing', { method: 'PUT', body }),
  addSpecial: (body: Body) => api<ClubSettings>('/manager/club/special-schedules', { method: 'POST', body }),
  editSpecial: (id: string, body: Body) =>
    api<ClubSettings>(`/manager/club/special-schedules/${id}`, { method: 'PATCH', body }),
  deleteSpecial: (id: string, version: number) =>
    api<ClubSettings>(`/manager/club/special-schedules/${id}`, { method: 'DELETE', query: { version } }),
  resubmit: () => api<ClubSettings>('/manager/club/resubmit', { method: 'POST' }),
  addCourt: (body: Body) => api<CourtSettings>('/manager/courts', { method: 'POST', body }),
  patchCourt: (id: string, body: Body) =>
    api<CourtSettings>(`/manager/courts/${id}`, { method: 'PATCH', body }),
  addBlock: (courtId: string, body: Body) =>
    api<{ block: Block; cancelled: number }>(`/manager/courts/${courtId}/blocks`, { method: 'POST', body }),
  removeBlock: (courtId: string, blockId: string) =>
    api<void>(`/manager/courts/${courtId}/blocks/${blockId}`, { method: 'DELETE' }),
}
