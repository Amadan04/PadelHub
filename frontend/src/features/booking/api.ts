import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { api } from '@/api/client'
import { qk } from '@/api/keys'
import { toTokenRequest, type CardValue } from '@/lib/card'
import type { Booking, BookingPage, PayMode } from './types'

/** GET /users/search, GET /me/recent-players: never emails or phones (D8, D15). */
export interface Person {
  userId: string
  name: string
  initials: string
  username: string
}

/** One invite in the checkout form: an account (userId) or an email with no account yet. */
export interface Invitee {
  key: string
  userId?: string
  email?: string
  name: string
  initials: string
}

export interface CardToken {
  token: string
  brand: string
  last4: string
  expiresAt: string
}

export interface AltSlot {
  clubId: string
  slug: string
  name: string
  courtId: string
  courtNumber: number
  start: string
  price: string
}

export interface Alternatives {
  sameClub: AltSlot[]
  otherClubs: AltSlot[]
}

export interface BookingBody {
  courtId: string
  slotStart: string
  payMode: PayMode
  cardToken?: string
  invitees: Array<{ userId: string } | { email: string }>
}

export function useRecentPlayers(enabled: boolean) {
  return useQuery({
    queryKey: ['recent-players'],
    queryFn: ({ signal }) => api<Person[]>('/me/recent-players', { signal }),
    enabled,
    staleTime: 5 * 60_000,
  })
}

export function useUserSearch(q: string) {
  const term = q.trim()
  return useQuery({
    queryKey: ['user-search', term.toLowerCase()],
    queryFn: ({ signal }) => api<Person[]>('/users/search', { signal, query: { q: term } }),
    enabled: term.length >= 3,
    staleTime: 30_000,
  })
}

/** Card details go straight to the token endpoint and are never kept (D1). */
export function tokenizeCard(card: CardValue) {
  return api<CardToken>('/payments/tokens', { method: 'POST', body: toTokenRequest(card) })
}

export function createBooking(body: BookingBody, key: string) {
  return api<Booking>('/bookings', { method: 'POST', body, headers: { 'Idempotency-Key': key } })
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
export const isEmail = (s: string) => EMAIL.test(s.trim())

export function emailInitials(email: string): string {
  return email.trim().slice(0, 2).toUpperCase()
}

export function useBooking(id: string) {
  return useQuery({
    queryKey: qk.booking(id),
    queryFn: ({ signal }) => api<Booking>(`/bookings/${id}`, { signal }),
  })
}

/** "PadelHub-PH-3XR8.ics": GET /bookings/{id}/calendar.ics saved through a temporary link. */
export async function downloadIcs(b: Pick<Booking, 'id' | 'code'>): Promise<string> {
  const res = await api<Response>(`/bookings/${b.id}/calendar.ics`, { raw: true })
  const url = URL.createObjectURL(await res.blob())
  const name = `PadelHub-${b.code}.ics`
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return name
}

/** 1h: upcoming (soonest first) or past (latest first), cursor-paged. */
export function useBookings(scope: 'upcoming' | 'past') {
  return useInfiniteQuery({
    queryKey: qk.bookings(scope),
    queryFn: ({ signal, pageParam }) =>
      api<BookingPage>('/bookings', { signal, query: { scope, cursor: pageParam } }),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
  })
}

export interface WaitlistEntry {
  id: string
  clubId: string
  clubSlug: string
  clubName: string
  courtId: string | null
  courtNumber: number | null
  slotStart: string
  businessDate: string
  whenLabel: string
  timeLabel: string
  notified: boolean
}

export function useMyWaitlist(enabled = true) {
  return useQuery({
    queryKey: qk.waitlist,
    queryFn: ({ signal }) => api<WaitlistEntry[]>('/waitlist', { signal }),
    enabled,
  })
}

export interface CancelResult extends Booking {
  late: boolean
  refundedFils: number
  waitlistNotified: number
}

export const bookingActions = {
  cancel: (id: string) => api<CancelResult>(`/bookings/${id}/cancel`, { method: 'POST', body: {} }),
  cash: (id: string, index: number, paid: boolean) =>
    api<Booking>(`/bookings/${id}/players/${index}/cash`, { method: 'POST', body: { paid } }),
  pay: (id: string, playerIndex: number | 'all', cardToken: string, key: string) =>
    api<Booking>(`/bookings/${id}/payments`, {
      method: 'POST',
      body: { playerIndex, cardToken },
      headers: { 'Idempotency-Key': key },
    }),
  leave: (id: string) => api<void>(`/bookings/${id}/leave`, { method: 'POST' }),
  invite: (id: string, who: { userId: string } | { email: string }) =>
    api<Booking>(`/bookings/${id}/invitees`, { method: 'POST', body: who }),
  leaveWaitlist: (entryId: string) => api<void>(`/waitlist/${entryId}`, { method: 'DELETE' }),
}
