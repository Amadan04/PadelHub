import { render, screen } from '@testing-library/react'
import { CourtCanvas } from './CourtCanvas'
import { courtX, dampK, nearAngle, portraitFactor, rallyHeight, VIEWS, BALL_R } from './courtSpec'
import { canUseWebGL } from './webgl'

describe('court maths (ported values)', () => {
  it('places picker courts 13 m apart, centred', () => {
    expect([0, 1, 2, 3].map((i) => courtX(i, 4))).toEqual([-19.5, -6.5, 6.5, 19.5])
    expect(courtX(0, 1)).toBe(0)
  })
  it('critically damped easing: k = 1 − 0.0015^dt', () => {
    expect(dampK(0)).toBe(0)
    expect(dampK(1 / 60)).toBeCloseTo(0.1028, 3)
    expect(dampK(1)).toBeCloseTo(0.9985, 4)
  })
  it('pushes the camera back on portrait screens, capped at 1.55', () => {
    expect(portraitFactor(16 / 9)).toBe(1)
    expect(portraitFactor(390 / 844)).toBe(1.55)
    expect(portraitFactor(1)).toBeCloseTo(1.1)
  })
  it('takes the short way round between angles', () => {
    expect(nearAngle(0.1, 2 * Math.PI)).toBeCloseTo(0)
    expect(nearAngle(6.2, 0.1)).toBeCloseTo(0.1 + 2 * Math.PI)
  })
  it('rally ball leaves at racket height, bounces at .72 and comes back up', () => {
    expect(rallyHeight(0)).toBeCloseTo(1.1)
    expect(rallyHeight(0.72 - 1e-9)).toBeCloseTo(BALL_R + 0.17, 3)
    expect(rallyHeight(0.999)).toBeCloseTo(1.1, 1)
    expect(rallyHeight(0.36)).toBeGreaterThan(2.5)
  })
  it('keeps the four onboarding views', () => {
    expect(VIEWS).toHaveLength(4)
    expect(VIEWS[2]?.r).toBe(17)
  })
})

describe('CourtCanvas fallback', () => {
  it('without WebGL keeps the poster, mounts no canvas, still states the summary', () => {
    expect(canUseWebGL()).toBe(false) // jsdom has no WebGL
    const { container } = render(<CourtCanvas mode="hero" summary="Padel court, four players rallying." />)
    expect(container.querySelector('picture img')).toHaveAttribute(
      'src',
      expect.stringMatching(/court-poster.*[.]webp$/),
    )
    expect(container.querySelector('picture img')).toHaveAttribute('fetchpriority', 'high')
    expect(container.querySelector('source')).toHaveAttribute('type', 'image/avif')
    expect(container.querySelector('canvas')).toBeNull()
    expect(screen.getByText('Padel court, four players rallying.')).toHaveAttribute('aria-live', 'polite')
  })
  it('picker mode without 3D shows the poster instead of an empty box (the court buttons still work)', () => {
    // jsdom has no WebGL, so the picker gives up on 3D straight away
    const { container } = render(<CourtCanvas mode="picker" courtStates={['free', 'booked']} />)
    expect(container.querySelector('picture img')).toHaveAttribute(
      'src',
      expect.stringMatching(/court-poster.*[.]webp$/),
    )
    expect(container.querySelector('canvas')).toBeNull()
  })
  it("keeps the caller's position class (relative would override absolute and collapse the box)", () => {
    const { container, rerender } = render(<CourtCanvas mode="hero" className="absolute inset-0" />)
    const root = container.firstElementChild!
    expect(root.className.split(' ')).toContain('absolute')
    expect(root.className.split(' ')).not.toContain('relative')
    rerender(<CourtCanvas mode="hero" className="h-40" />)
    expect(container.firstElementChild!.className.split(' ')).toContain('relative')
  })
})
