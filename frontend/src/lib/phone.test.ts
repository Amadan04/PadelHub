import { localPhone } from './phone'

describe('localPhone', () => {
  it('keeps the 8-digit local number from autofill and pasted formats', () => {
    expect(localPhone('+973 3333 4444')).toBe('33334444')
    expect(localPhone('0097333334444')).toBe('33334444')
    expect(localPhone('3333-4444')).toBe('33334444')
    expect(localPhone('3333')).toBe('3333')
    expect(localPhone('333344445')).toBe('33334444')
  })
})
