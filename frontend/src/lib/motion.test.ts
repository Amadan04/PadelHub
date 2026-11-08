import { defaultKind, listItemMotion, pageMotion, sheetMotion, toastMotion } from './motion'

describe('motion presets', () => {
  it('reduced motion turns every transition into a 260 ms fade', () => {
    for (const m of [
      pageMotion('flip', true),
      sheetMotion(true),
      toastMotion(true),
      listItemMotion(3, true),
    ]) {
      expect(m.initial).toEqual({ opacity: 0 })
      expect(m.transition).toEqual({ duration: 0.26 })
    }
  })
  it('uses the design timings', () => {
    expect(pageMotion('fwd', false).transition).toMatchObject({ duration: 0.64 })
    expect(pageMotion('flip', false).transition).toMatchObject({ duration: 0.95 })
    expect(listItemMotion(2, false).transition).toMatchObject({ duration: 0.52, delay: 0.14 })
    expect(String(pageMotion('zoom', false).initial.transform)).toContain('translateZ(380px)')
  })
  it('deeper routes go forward, shallower go back', () => {
    expect(defaultKind('/play', '/clubs/saar-padel-club')).toBe('fwd')
    expect(defaultKind('/clubs/saar-padel-club', '/play')).toBe('back')
  })
})
