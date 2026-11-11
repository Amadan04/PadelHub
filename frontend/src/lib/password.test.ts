import { describe, expect, it } from 'vitest'
import { passwordProblem, passwordRules, passwordStrength } from './password'

describe('password policy (P-26)', () => {
  it('needs 8+ characters with a letter and a number', () => {
    expect(passwordProblem('short1')).toMatch(/8 characters/)
    expect(passwordProblem('courtcourt')).toMatch(/letter and one number/)
    expect(passwordProblem('1234567890')).toMatch(/letter and one number/)
    expect(passwordProblem('court-time-90')).toBeNull()
  })

  it("rejects the user's own username or email name", () => {
    expect(passwordProblem('Sandstorm7-x', ['sandstorm7', 'a@b.bh'])).toMatch(/username or email/)
    expect(passwordProblem('falconwing-9', ['zz', 'falconwing@example.com'])).toMatch(/username or email/)
    // 3-letter names don't block normal words
    expect(passwordProblem('alibaba-2026', ['ali', 'ali@x.bh'])).toBeNull()
  })

  it('lists the personal rule only when the name is known', () => {
    expect(passwordRules('x').map((r) => r.id)).toEqual(['length', 'mix'])
    expect(passwordRules('x', ['noor99']).map((r) => r.id)).toEqual(['length', 'mix', 'personal'])
  })

  it('scores weak to strong', () => {
    expect(passwordStrength('abc')).toBe(0)
    expect(passwordStrength('password12')).toBeLessThanOrEqual(1)
    expect(passwordStrength('court-time-90')).toBeGreaterThanOrEqual(2)
    expect(passwordStrength('Blue-Lagoon-Serve-47!')).toBe(4)
  })
})
