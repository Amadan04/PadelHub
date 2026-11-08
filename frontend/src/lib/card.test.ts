import { brandOf, expiryValid, formatCardNumber, formatExpiry, luhnValid } from './card'

describe('card input', () => {
  it('formats and validates', () => {
    expect(formatCardNumber('4242424242424242')).toBe('4242 4242 4242 4242')
    expect(luhnValid('4242 4242 4242 4242')).toBe(true)
    expect(luhnValid('4242 4242 4242 4241')).toBe(false)
    expect(formatExpiry('1230')).toBe('12/30')
    expect(expiryValid('12/30', new Date('2026-11-12'))).toBe(true)
    expect(expiryValid('10/26', new Date('2026-11-12'))).toBe(false)
    expect(expiryValid('13/30')).toBe(false)
    expect(brandOf('4242')).toBe('visa')
    expect(brandOf('5555')).toBe('mastercard')
    expect(brandOf('9')).toBe('card')
  })
})
