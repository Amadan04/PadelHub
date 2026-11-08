/**
 * Client copy of the slot grid rules (backend app/services/slots.py, BR-01..BR-03) for live previews:
 * 90-minute slots back to back from the first slot; the last one ends at or before closing; closing at or
 * before opening means after midnight.
 */
import type { Band, DayEntry } from './settings'

export const SLOT = 90
const DAY = 1440

export function toMin(hhmm: string): number {
  const [h = 0, m = 0] = hhmm.split(':').map(Number)
  return h * 60 + m
}

export function fmtMin(min: number): string {
  const m = ((min % DAY) + DAY) % DAY
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
}

export function hours(e: DayEntry): { open: number; close: number; first: number } | null {
  if (e.closed || !e.open || !e.close) return null
  const open = toMin(e.open)
  let close = toMin(e.close)
  if (close <= open) close += DAY
  let first = toMin(e.firstSlot || e.open)
  if (first < open) first += DAY
  return { open, close, first }
}

/** Same messages as the API (validate_day_entry). */
export function dayError(e: DayEntry): string | null {
  if (e.closed) return null
  if (!e.open || !e.close) return 'Set opening and closing times.'
  const h = hours(e)!
  if (h.first >= h.close) return 'The first slot must start before closing.'
  if (h.first + SLOT > h.close) return 'There must be room for at least one 90-minute slot.'
  return null
}

/** Slot starts in minutes after the business day's midnight (may be ≥ 1440 after midnight). */
export function slotStarts(e: DayEntry): number[] {
  const h = hours(e)
  if (!h || dayError(e)) return []
  const out: number[] = []
  for (let m = h.first; m + SLOT <= h.close; m += SLOT) out.push(m)
  return out
}

/** "6 slots: 16:00, 17:30, 19:00, 20:30, 22:00, 23:30" */
export function previewLine(e: DayEntry): string {
  if (e.closed) return 'Closed'
  const err = dayError(e)
  if (err) return err
  const s = slotStarts(e)
  return `${s.length} slot${s.length === 1 ? '' : 's'}: ${s.map(fmtMin).join(', ')}`
}

/** First-slot choices: every 30 minutes from opening while a 90-minute slot still fits. */
export function firstSlotOptions(e: DayEntry): string[] {
  const h = e.open && e.close ? hours({ ...e, closed: false, firstSlot: e.open }) : null
  if (!h) return []
  const out: string[] = []
  for (let m = h.open; m + SLOT <= h.close; m += 30) out.push(fmtMin(m))
  return out
}

/** BR-10: the band with the latest `from` at or before the slot start, for that weekday. */
export function bandPrice(bands: Band[], weekday: number, startMin: number): string | null {
  let price: string | null = null
  let best = -1
  for (const b of bands) {
    if (!b.days.includes(weekday)) continue
    const from = toMin(b.from)
    if (from <= startMin && from >= best) {
      best = from
      price = b.price
    }
  }
  return price
}

/** "Every slot needs a price: Sun 16:00 has none" (same wording as the API), or null. */
export function missingPrice(bands: Band[], week: DayEntry[]): string | null {
  const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  for (const e of [...week].sort((a, b) => a.day - b.day)) {
    for (const s of slotStarts(e)) {
      if (bandPrice(bands, e.day, s) === null)
        return `Every slot needs a price: ${names[e.day]} ${fmtMin(s)} has none`
    }
  }
  return null
}
