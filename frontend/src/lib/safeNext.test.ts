import { safeNext } from './safeNext'

describe('safeNext', () => {
  it('keeps same-site paths', () => {
    expect(safeNext('/clubs/saar?date=2026-11-12&slot=x')).toBe('/clubs/saar?date=2026-11-12&slot=x')
    expect(safeNext('/')).toBe('/')
  })
  it('refuses anything that could leave the site', () => {
    for (const bad of [
      '//evil.com',
      '/\\evil.com',
      '/\\/evil.com',
      'https://evil.com',
      'evil.com',
      '/%0d\n/x',
      '',
      null,
    ])
      expect(safeNext(bad)).toBeNull()
  })
})
