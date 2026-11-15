/** Display times in Bahrain (UTC+3, no DST). The API speaks UTC ISO strings. */
const TZ = 'Asia/Bahrain'

const dayFmt = new Intl.DateTimeFormat('en-GB', {
  timeZone: TZ,
  weekday: 'short',
  day: 'numeric',
  month: 'short',
})
const hmFmt = new Intl.DateTimeFormat('en-GB', {
  timeZone: TZ,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})
const ymdFmt = new Intl.DateTimeFormat('en-CA', {
  timeZone: TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

export function toDate(value: string | Date): Date {
  return typeof value === 'string' ? new Date(value) : value
}

/** "19:00" */
export function hhmm(value: string | Date): string {
  return hmFmt.format(toDate(value))
}

/** "19:00–20:30" */
export function range(start: string | Date, end: string | Date): string {
  return `${hhmm(start)}–${hhmm(end)}`
}

/** Bahrain calendar date "2026-11-12" for an instant */
export function bahrainYmd(value: string | Date = new Date()): string {
  return ymdFmt.format(toDate(value))
}

export function addDays(ymd: string, days: number): string {
  const d = new Date(`${ymd}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

function parts(ymd: string): { weekday: string; day: string; month: string } {
  const p = dayFmt.formatToParts(new Date(`${ymd}T12:00:00Z`))
  const get = (t: string) => p.find((x) => x.type === t)?.value ?? ''
  return { weekday: get('weekday'), day: get('day'), month: get('month') }
}

/** "Thu 12 Nov"; "Today, 12 Nov" / "Tomorrow, 13 Nov" relative to now */
export function dayLabel(ymd: string, now: Date = new Date()): string {
  const { weekday, day, month } = parts(ymd)
  const today = bahrainYmd(now)
  if (ymd === today) return `Today, ${day} ${month}`
  if (ymd === addDays(today, 1)) return `Tomorrow, ${day} ${month}`
  return `${weekday} ${day} ${month}`
}

/** Date strip tile: ["Today" | "Thu", "12"] */
export function dayTile(ymd: string, now: Date = new Date()): [string, string] {
  const { weekday, day } = parts(ymd)
  return [ymd === bahrainYmd(now) ? 'Today' : weekday, day]
}

/**
 * Accessible name of a date tile: starts with the tile's visible text (WCAG 2.5.3), then the month and
 * "tomorrow" when it applies: "Today 12 Nov", "Fri 13 Nov, tomorrow", "Sat 14 Nov"
 */
export function dayTileLabel(ymd: string, now: Date = new Date()): string {
  const [day, num] = dayTile(ymd, now)
  const { month } = parts(ymd)
  const tomorrow = ymd === addDays(bahrainYmd(now), 1) ? ', tomorrow' : ''
  return `${day} ${num} ${month}${tomorrow}`
}

/** "12 min", "2 h", "3 d", "now" */
export function relative(value: string | Date, now: Date = new Date()): string {
  const s = Math.max(0, Math.round((now.getTime() - toDate(value).getTime()) / 1000))
  if (s < 60) return 'now'
  if (s < 3600) return `${Math.floor(s / 60)} min`
  if (s < 86400) return `${Math.floor(s / 3600)} h`
  return `${Math.floor(s / 86400)} d`
}
