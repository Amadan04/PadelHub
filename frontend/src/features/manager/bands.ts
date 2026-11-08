import type { Band } from './settings'

export const PRICE_RE = /^\d{1,3}(\.\d{1,3})?$/

/** First problem in a band list, or null. Prices are BHD with up to 3 decimals, above zero. */
export function bandsError(bands: Band[]): string | null {
  if (!bands.length) return 'Add at least one price band.'
  for (const [i, b] of bands.entries()) {
    if (!b.days.length) return `Band ${i + 1}: pick at least one day.`
    if (!/^\d{2}:\d{2}$/.test(b.from)) return `Band ${i + 1}: set a start time.`
    if (!PRICE_RE.test(b.price) || Number(b.price) <= 0) return `Band ${i + 1}: enter a price like 14.000.`
  }
  return null
}

export function normalizeBands(bands: Band[]): Band[] {
  return bands.map((b) => ({ days: [...b.days].sort(), from: b.from, price: Number(b.price).toFixed(3) }))
}
