import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { api } from '@/api/client'
import { qk, REFRESH } from '@/api/keys'

export type CellStatus = 'booked' | 'checked_in' | 'completed' | 'no_show'

export type TodayCell =
  | {
      kind: 'booking'
      bookingId: string
      label: string
      status: CellStatus
      statusLabel: string
      flagged: boolean
    }
  | { kind: 'free' | 'past' | 'blocked' | 'closed' }

export interface Flag {
  userId: string
  name: string
  noShows: string[]
  noShowLabels: string[]
  message: string
}

export interface Rejection {
  reasonCode: string
  note: string | null
}

export interface Today {
  club: {
    id: string
    name: string
    slug: string
    status: 'pending' | 'approved' | 'rejected' | 'suspended'
    rejection: Rejection | null
  }
  date: string
  dateLabel: string
  isToday: boolean
  courts: Array<{ id: string; number: number; name: string }>
  slots: Array<{ start: string; end: string; label: string; range: string }>
  cells: TodayCell[][]
  inPlay: number[]
  kpis: { bookings: number; checkedIn: number; completed: number; noShows: number }
  flags: Flag[]
}

export type StatusAction = 'check_in' | 'complete' | 'no_show' | 'undo'

export interface ManagerBooking {
  id: string
  code: string
  courtNumber: number
  slotStart: string
  slotEnd: string
  range: string
  whenLabel: string
  label: string
  status: CellStatus
  statusLabel: string
  source: 'app' | 'walk_in' | 'phone'
  payMode: string
  price: string
  players: Array<{
    name: string
    phone: string | null
    role: 'booker' | 'invitee' | 'walk_in'
    pending?: boolean
    paid?: boolean
    flagged: boolean
  }>
  actions: StatusAction[]
  canCancel: boolean
}

export interface Report {
  from: string
  to: string
  label: string
  isWeek: boolean
  kpis: { occupancy: number; bookings: number; noShowRate: number; revenue: string }
  deltas: { occupancy: number; bookings: number; noShowRate: number; revenue: string }
  peakHours: Array<{ time: string; bookings: number; pct: number }>
  occupancyByCourt: Array<{ courtId: string; number: number; label: string; pct: number }>
  csvName: string
}

export const REJECTION_TEXT: Record<string, string> = {
  missing_cr: 'Missing CR document',
  address_unclear: 'Address or location unclear',
  duplicate: 'Duplicate of an existing club',
  other: 'Other',
}

export function rejectionText(r: Rejection | null | undefined): string {
  if (!r) return 'see the admin note'
  const base = REJECTION_TEXT[r.reasonCode] ?? r.reasonCode
  // no trailing full stop: callers end the sentence
  return (r.note ? `${base}. ${r.note}` : base).replace(/[.\s]+$/, '')
}

export function useToday(date: string) {
  return useQuery({
    queryKey: qk.managerToday(date),
    queryFn: ({ signal }) => api<Today>('/manager/today', { signal, query: { date } }),
    refetchInterval: REFRESH.managerToday,
    placeholderData: keepPreviousData,
  })
}

export function useManagerBooking(id: string | null) {
  return useQuery({
    queryKey: ['manager', 'booking', id],
    queryFn: ({ signal }) => api<ManagerBooking>(`/manager/bookings/${id}`, { signal }),
    enabled: id !== null,
  })
}

export function useReport(from: string, to: string) {
  return useQuery({
    queryKey: qk.managerReports(from, to),
    queryFn: ({ signal }) => api<Report>('/manager/reports', { signal, query: { from, to } }),
    placeholderData: keepPreviousData,
  })
}

export const managerActions = {
  status: (id: string, action: StatusAction) =>
    api<ManagerBooking>(`/manager/bookings/${id}/status`, { method: 'POST', body: { action } }),
  cancel: (id: string, reason: string) =>
    api<{ id: string; late: boolean; refundedFils: number; waitlistNotified: number }>(
      `/manager/bookings/${id}/cancel`,
      { method: 'POST', body: { reason } },
    ),
  walkIn: (body: {
    courtId: string
    slotStart: string
    walkIn: { name: string; phone?: string | null }
    source: 'walk_in' | 'phone'
  }) => api<ManagerBooking>('/manager/bookings', { method: 'POST', body }),
}

/** Download the report CSV (auth header needed, so not a plain link). */
export async function downloadReportCsv(from: string, to: string, name: string): Promise<string> {
  const res = await api<Response>('/manager/reports.csv', { raw: true, query: { from, to } })
  const url = URL.createObjectURL(await res.blob())
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return name
}
