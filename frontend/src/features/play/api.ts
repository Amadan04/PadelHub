import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { api } from '@/api/client'
import { REFRESH } from '@/api/keys'

/** Shapes from backend/app/models/play.py (P-29). Times are UTC ISO; column labels are Bahrain HH:MM. */
export interface GlanceCell {
  start: string | null
  free: number | null
}

export interface GlanceRow {
  clubId: string
  slug: string
  name: string
  cells: GlanceCell[]
}

export interface Glance {
  date: string
  columns: string[]
  selected: string
  rows: GlanceRow[]
}

export interface CrewMember {
  userId: string
  name: string
  initials: string
}

export interface Usual {
  club: { id: string; slug: string; name: string }
  weekday: string
  time: string
  crew: CrewMember[]
  games: number
  next: { date: string; slotStart: string; label: string; courtNumber: number | null } | null
}

/** Free courts per club for six slots around the chosen time. Keyed under 'clubs' so booking changes refresh it. */
export function useGlance(date: string, time: string) {
  return useQuery({
    queryKey: ['clubs', 'glance', date, time],
    queryFn: ({ signal }) => api<Glance>('/clubs/glance', { signal, query: { date, time } }),
    refetchInterval: REFRESH.clubs,
    placeholderData: keepPreviousData,
  })
}

/** The player's repeat game, or null. Keyed under 'bookings' so a new booking refreshes it. */
export function useUsual(enabled: boolean) {
  return useQuery({
    queryKey: ['bookings', 'usual'],
    queryFn: ({ signal }) => api<Usual | null>('/me/usual', { signal }),
    enabled,
    staleTime: 60_000,
  })
}

/** "Saar Padel Club" → "Saar", "Juffair Smash Arena" → "Juffair": short names for the heatmap rows. */
export function shortClubName(name: string): string {
  const short = name
    .replace(/\b(padel club|smash arena|padel|club|arena|house|centre|center)\b/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim()
  return short || name
}
