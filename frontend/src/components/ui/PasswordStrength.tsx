import { cn } from '@/lib/cn'
import { passwordRules, passwordStrength, STRENGTH_LABELS } from '@/lib/password'

const BAR = ['bg-danger', 'bg-danger', 'bg-lime', 'bg-court', 'bg-court-deep'] as const

/**
 * Strength bar and rule checklist shown under a "new password" field (P-26). The bar is decorative; the
 * label and the checklist carry the same information as text. `id` lets the field point at it with
 * aria-describedby.
 */
export function PasswordStrength({
  id,
  password,
  personal = [],
}: {
  id?: string
  password: string
  personal?: readonly (string | undefined)[]
}) {
  const score = passwordStrength(password, personal)
  const rules = passwordRules(password, personal)
  return (
    <div id={id} className="mt-0.5 flex flex-col gap-1.5" data-testid="password-strength">
      <div className="flex items-center gap-2">
        <div aria-hidden="true" className="grid flex-1 grid-cols-4 gap-1">
          {[1, 2, 3, 4].map((i) => (
            <span
              key={i}
              className={cn(
                'h-1.5 rounded-full transition-colors',
                // a rule-breaking password still lights the first segment red
                password && (score >= i || (score === 0 && i === 1)) ? BAR[score] : 'bg-border',
              )}
            />
          ))}
        </div>
        <span className="w-[68px] text-right text-xs font-semibold text-muted" aria-live="polite">
          {password ? STRENGTH_LABELS[score] : ''}
        </span>
      </div>
      <ul className="m-0 flex list-none flex-col gap-0.5 p-0 text-xs">
        {rules.map((r) => (
          <li key={r.id} className={cn('flex gap-1.5', r.ok ? 'text-court' : 'text-muted')}>
            <span aria-hidden="true">{r.ok ? '✓' : '○'}</span>
            <span>
              {r.label}
              <span className="sr-only">{r.ok ? ' (done)' : ' (not yet)'}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
