/** Card input helpers. The number is tokenised by the API at once and never stored client-side. */
export function digits(value: string): string {
  return value.replace(/\D/g, '')
}

export function formatCardNumber(value: string): string {
  return digits(value)
    .slice(0, 16)
    .replace(/(\d{4})(?=\d)/g, '$1 ')
}

export function luhnValid(value: string): boolean {
  const d = digits(value)
  if (d.length < 12 || d.length > 19) return false
  let sum = 0
  for (let i = 0; i < d.length; i++) {
    let n = Number(d[d.length - 1 - i])
    if (i % 2 === 1) {
      n *= 2
      if (n > 9) n -= 9
    }
    sum += n
  }
  return sum % 10 === 0
}

export function formatExpiry(value: string): string {
  const d = digits(value).slice(0, 4)
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d
}

export function expiryValid(value: string, now: Date = new Date()): boolean {
  const m = /^(\d{2})\/(\d{2})$/.exec(value)
  if (!m) return false
  const month = Number(m[1])
  const year = 2000 + Number(m[2])
  if (month < 1 || month > 12) return false
  return year > now.getFullYear() || (year === now.getFullYear() && month >= now.getMonth() + 1)
}

export function brandOf(value: string): 'visa' | 'mastercard' | 'card' {
  const d = digits(value)
  if (d.startsWith('4')) return 'visa'
  if (/^5[1-5]/.test(d) || /^2[2-7]/.test(d)) return 'mastercard'
  return 'card'
}

export interface CardValue {
  number: string
  expiry: string
  cvc: string
  name: string
}

export const EMPTY_CARD: CardValue = { number: '', expiry: '', cvc: '', name: '' }

export type CardErrors = Partial<Record<keyof CardValue, string>>

export function validateCard(v: CardValue, now: Date = new Date()): CardErrors {
  const e: CardErrors = {}
  if (!luhnValid(v.number)) e.number = 'Check the card number.'
  if (!expiryValid(v.expiry, now)) e.expiry = 'Use MM/YY, not in the past.'
  if (!/^\d{3,4}$/.test(v.cvc)) e.cvc = '3 or 4 digits.'
  if (v.name.trim().length < 2) e.name = 'Name as it appears on the card.'
  return e
}

/** For the API: { number, expMonth, expYear, cvc, name } */
export function toTokenRequest(v: CardValue) {
  const [mm = '0', yy = '0'] = v.expiry.split('/')
  return {
    number: digits(v.number),
    expMonth: Number(mm),
    expYear: 2000 + Number(yy),
    cvc: v.cvc,
    name: v.name.trim(),
  }
}
