import { filsToStr, formatBhd, parseBhd } from './money'
import { equalSplit, leftover } from './split'
import { addDays, bahrainYmd, dayLabel, dayTile, dayTileLabel, hhmm, range, relative } from './time'

describe('money', () => {
  it('parses API strings to integer fils', () => {
    expect(parseBhd('12.000')).toBe(12000)
    expect(parseBhd('2.375')).toBe(2375)
    expect(parseBhd('0.5')).toBe(500)
    expect(parseBhd('-1.250')).toBe(-1250)
    expect(() => parseBhd('12,5')).toThrow()
  })
  it('formats fils without floating point drift', () => {
    expect(formatBhd(10500)).toBe('BHD 10.500')
    expect(filsToStr(7)).toBe('0.007')
    expect(filsToStr(-1250)).toBe('-1.250')
    expect(formatBhd(parseBhd('0.1') + parseBhd('0.2'))).toBe('BHD 0.300')
  })
})

describe('split (BR-40)', () => {
  it('gives leftover fils to the booker and always sums to the price', () => {
    expect(equalSplit(10000, 3)).toEqual([3334, 3333, 3333])
    expect(equalSplit(9500, 4)).toEqual([2375, 2375, 2375, 2375])
    expect(leftover(10000, 3)).toBe(1)
    for (const p of [1, 7, 9999, 14000]) {
      for (let n = 1; n <= 4; n++) expect(equalSplit(p, n).reduce((a, b) => a + b, 0)).toBe(p)
    }
    expect(() => equalSplit(100, 0)).toThrow()
  })
})

describe('time (Bahrain, UTC+3)', () => {
  const now = new Date('2026-11-12T07:00:00Z') // 10:00 Bahrain, Thu 12 Nov
  it('formats instants in Bahrain time', () => {
    expect(hhmm('2026-11-12T17:30:00Z')).toBe('20:30')
    expect(range('2026-11-12T19:00:00Z', '2026-11-12T20:30:00Z')).toBe('22:00–23:30')
    expect(bahrainYmd('2026-11-12T22:00:00Z')).toBe('2026-11-13')
  })
  it('labels days relative to today', () => {
    expect(dayLabel('2026-11-12', now)).toBe('Today, 12 Nov')
    expect(dayLabel('2026-11-13', now)).toBe('Tomorrow, 13 Nov')
    expect(dayLabel('2026-11-14', now)).toBe('Sat 14 Nov')
    expect(dayTile('2026-11-12', now)).toEqual(['Today', '12'])
    expect(dayTile('2026-11-15', now)).toEqual(['Sun', '15'])
    expect(dayTileLabel('2026-11-12', now)).toBe('Today 12 Nov')
    expect(dayTileLabel('2026-11-13', now)).toBe('Fri 13 Nov, tomorrow')
    expect(dayTileLabel('2026-11-14', now)).toBe('Sat 14 Nov')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
  })
  it('gives short relative times', () => {
    expect(relative('2026-11-12T06:59:30Z', now)).toBe('now')
    expect(relative('2026-11-12T06:48:00Z', now)).toBe('12 min')
    expect(relative('2026-11-12T05:00:00Z', now)).toBe('2 h')
    expect(relative('2026-11-09T07:00:00Z', now)).toBe('3 d')
  })
})
