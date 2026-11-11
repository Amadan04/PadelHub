/**
 * Password policy (BR-110, P-26), mirrored from backend/app/core/passwords.py, which stays the authority
 * (it also rejects the most common passwords). The checklist and the strength bar on every "new password"
 * field come from here.
 */

export interface PasswordRule {
  id: 'length' | 'mix' | 'personal'
  label: string
  ok: boolean
}

/** Username and the part of the email before @, 4+ characters (same as the API). */
function personalParts(personal: readonly (string | undefined)[]): string[] {
  return personal.map((p) => (p ?? '').trim().toLowerCase().split('@')[0] ?? '').filter((p) => p.length >= 4)
}

export function passwordRules(pw: string, personal: readonly (string | undefined)[] = []): PasswordRule[] {
  const low = pw.toLowerCase()
  const parts = personalParts(personal)
  const rules: PasswordRule[] = [
    { id: 'length', label: '8 or more characters', ok: pw.length >= 8 && pw.length <= 128 },
    { id: 'mix', label: 'At least one letter and one number', ok: /[A-Za-z]/.test(pw) && /\d/.test(pw) },
  ]
  if (parts.length) {
    rules.push({
      id: 'personal',
      label: "Doesn't contain your username or email",
      ok: pw.length > 0 && !parts.some((p) => low.includes(p)),
    })
  }
  return rules
}

/** The message for the first rule the password breaks (for form validation), or null. */
export function passwordProblem(pw: string, personal: readonly (string | undefined)[] = []): string | null {
  if (pw.length > 128) return 'Use at most 128 characters.'
  const bad = passwordRules(pw, personal).find((r) => !r.ok)
  if (!bad) return null
  return {
    length: 'Use at least 8 characters.',
    mix: 'Use at least one letter and one number.',
    personal: "Don't use your username or email in your password.",
  }[bad.id]
}

export const STRENGTH_LABELS = ['Too weak', 'Weak', 'Fair', 'Good', 'Strong'] as const
export type StrengthScore = 0 | 1 | 2 | 3 | 4

/**
 * A rough 0–4 score for the bar: length and character variety add points; repeats, runs like "1234" or
 * "abcd" and keyboard rows take them away. Anything that breaks a rule scores 0.
 */
export function passwordStrength(pw: string, personal: readonly (string | undefined)[] = []): StrengthScore {
  if (passwordProblem(pw, personal)) return 0
  const classes = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(pw)).length
  let s = 1
  if (pw.length >= 10) s++
  if (pw.length >= 14) s++
  if (classes >= 3) s++
  if (classes === 4 && pw.length >= 12) s++
  const low = pw.toLowerCase()
  if (/(.)\1\1/.test(pw)) s--
  if (/0123|1234|2345|3456|4567|5678|6789|abcd|bcde|qwer|asdf|zxcv|pass|word/.test(low)) s--
  return Math.max(1, Math.min(4, s)) as StrengthScore
}
