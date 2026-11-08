import * as RadioGroup from '@radix-ui/react-radio-group'
import { cn } from '@/lib/cn'
import { STAR_WORDS } from '@/lib/stars'

/** Display stars (★/☆ in court). Screen readers get "4.6 out of 5". */
export function Stars({
  value,
  outOf = 5,
  className,
}: {
  value: number
  outOf?: number
  className?: string
}) {
  const full = Math.round(value)
  return (
    <span
      className={cn('inline-flex text-court', className)}
      role="img"
      aria-label={`${value} out of ${outOf} stars`}
    >
      {Array.from({ length: outOf }, (_, i) => (
        <span key={i} aria-hidden="true">
          {i < full ? '★' : '☆'}
        </span>
      ))}
    </span>
  )
}

/** 56px star tiles with radio-group semantics (review screen). */
export function StarInput({
  value,
  onChange,
  label = 'Your rating',
}: {
  value: number
  onChange: (v: number) => void
  label?: string
}) {
  return (
    <RadioGroup.Root
      value={value ? String(value) : ''}
      onValueChange={(v) => onChange(Number(v))}
      aria-label={label}
      orientation="horizontal"
      className="flex gap-2"
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <RadioGroup.Item
          key={n}
          value={String(n)}
          aria-label={`${n} star${n > 1 ? 's' : ''}: ${STAR_WORDS[n]}`}
          className={cn(
            'grid size-14 place-items-center rounded-control text-[28px] leading-none',
            n <= value
              ? 'border border-lime bg-lime text-ink'
              : 'border border-border bg-surface text-border',
          )}
        >
          <span aria-hidden="true">★</span>
        </RadioGroup.Item>
      ))}
    </RadioGroup.Root>
  )
}
