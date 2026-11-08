import { formatBhd, parseBhd } from '@/lib/money'
import { addDays } from '@/lib/time'

/** Sun..Sat week containing `ymd` (BR-96 default range). */
export function weekOf(ymd: string): [string, string] {
  const dow = new Date(`${ymd}T12:00:00Z`).getUTCDay()
  const from = addDays(ymd, -dow)
  return [from, addDays(from, 6)]
}

/** "BHD 1,512.000" */
export function bhdGrouped(value: string): string {
  const [whole = '0', frac = '000'] = formatBhd(parseBhd(value)).slice(4).split('.')
  const neg = whole.startsWith('-')
  const digits = neg ? whole.slice(1) : whole
  return `BHD ${neg ? '−' : ''}${digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}.${frac}`
}
