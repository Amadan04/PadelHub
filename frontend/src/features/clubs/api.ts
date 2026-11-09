import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { api } from '@/api/client'
import { qk, REFRESH } from '@/api/keys'

/** Shapes from backend/app/models/clubs.py. Money is "12.000"; times are UTC ISO. */
export interface MatchedSlot {
  start: string
  end: string
  freeCourts: number
  hot: boolean
  price: string
}

export interface ClubCard {
  id: string
  slug: string
  name: string
  area: string
  governorate: string
  type: string
  rating: number | null
  reviewCount: number
  fromPrice: string
  photo: { url: string; alt: string } | null
  matchedSlot: MatchedSlot
  nearest: {
    sameClub?: string | null
    otherClub?: { clubId: string; slug: string; name: string; start: string } | null
  } | null
  quickTimes: string[]
}

export interface SearchOut {
  summary: { clubs: number; freeCourts: number; time: string; date: string }
  items: ClubCard[]
}

export interface Court {
  id: string
  number: number
  name: string
  type: string
  surface: string
}

export interface ClubDetail {
  id: string
  slug: string
  name: string
  area: string
  governorate: string
  address: string
  type: string
  amenities: string[]
  photos: Array<{ url: string; alt: string }>
  hoursLabel: string
  peakLabel: string | null
  rating: number | null
  reviewCount: number
  courts: Court[]
  status: string
  cancellationDeadlineHours: number
  bookingHorizonDays: number
  fromPrice: string
}

export type CellStatus = 'free' | 'booked' | 'blocked' | 'past' | 'mine' | 'closed'

export interface SlotOut {
  start: string
  end: string
  label: string
  price: string
  freeCourts: number
  hot: boolean
  waiting: number
  status: 'open' | 'full' | 'past' | 'closed'
}

export interface Availability {
  clubId: string
  businessDate: string
  closed: boolean
  specialLabel: string | null
  peakLabel: string | null
  courts: Court[]
  slots: SlotOut[]
  cells: Array<Array<{ status: CellStatus; price: string }>>
}

export interface ReviewPage {
  avg: number | null
  count: number
  items: Array<{
    id: string
    rating: number
    comment: string
    authorName: string
    createdAt: string
    mine: boolean
  }>
  nextCursor: string | null
}

export interface SearchFilters {
  date: string
  time: string
  gov: string
  type: string
  q: string
}

export function useClubsSearch(f: SearchFilters) {
  return useQuery({
    queryKey: qk.clubs({ ...f }),
    queryFn: ({ signal }) =>
      api<SearchOut>('/clubs', {
        signal,
        query: {
          date: f.date,
          time: f.time,
          gov: f.gov === 'All' ? '' : f.gov,
          type: f.type === 'Any' ? '' : f.type.toLowerCase(),
          q: f.q,
        },
      }),
    placeholderData: keepPreviousData,
    refetchInterval: REFRESH.clubs,
  })
}

export function useClub(slug: string) {
  return useQuery({
    queryKey: qk.club(slug),
    queryFn: ({ signal }) => api<ClubDetail>(`/clubs/${encodeURIComponent(slug)}`, { signal }),
    staleTime: 60_000,
  })
}

export function useAvailability(slug: string, date: string) {
  return useQuery({
    queryKey: qk.availability(slug, date),
    queryFn: ({ signal }) =>
      api<Availability>(`/clubs/${encodeURIComponent(slug)}/availability`, { signal, query: { date } }),
    refetchInterval: REFRESH.availability,
    refetchOnWindowFocus: true,
    placeholderData: keepPreviousData,
  })
}

/** Reviews, newest first, cursor-paged (the club page shows 3; the sheet loads more). */
export function useClubReviews(slug: string) {
  return useInfiniteQuery({
    queryKey: ['reviews', slug],
    queryFn: ({ signal, pageParam }) =>
      api<ReviewPage>(`/clubs/${encodeURIComponent(slug)}/reviews`, { signal, query: { cursor: pageParam } }),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
    staleTime: 60_000,
  })
}

/** Time chips every 30 min, 06:00–23:30 (D4a). */
export const TIME_CHIPS: string[] = Array.from({ length: 36 }, (_, i) => {
  const m = 6 * 60 + i * 30
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
})

export const GOV_CHIPS = ['All', 'Capital', 'Muharraq', 'Northern', 'Southern'] as const
export const TYPE_CHIPS = ['Any', 'Indoor', 'Outdoor'] as const

/** Default time: the next half hour at least 30 minutes from now (Bahrain), clamped to the chip range. */
export function defaultTime(now: Date = new Date()): string {
  const local = new Date(now.getTime() + 3 * 3600_000)
  const mins = local.getUTCHours() * 60 + local.getUTCMinutes() + 30
  const rounded = Math.ceil(mins / 30) * 30
  const clamped = Math.min(23 * 60 + 30, Math.max(6 * 60, rounded))
  return `${String(Math.floor(clamped / 60)).padStart(2, '0')}:${String(clamped % 60).padStart(2, '0')}`
}
