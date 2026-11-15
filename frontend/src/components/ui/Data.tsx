import { m as motion, useReducedMotionConfig } from 'framer-motion'
import { barMotion } from '@/lib/motion'
import { cn } from '@/lib/cn'

/** KPI tile: label, display value, optional delta (manager Today / Reports). */
export function KpiTile({
  label,
  value,
  delta,
  size = 32,
  className,
}: {
  label: string
  value: string
  delta?: string
  size?: 30 | 32
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex flex-col justify-between gap-2 rounded-card border border-border bg-surface p-4',
        className,
      )}
    >
      <div className="text-[13px] font-medium text-muted">{label}</div>
      <div className="display leading-none" style={{ fontSize: size }}>
        {value}
      </div>
      {delta && <div className="text-xs font-semibold text-court">{delta}</div>}
    </div>
  )
}

/** One bar (vertical or horizontal) that grows in; the value is also given as text for screen readers. */
export function Bar({
  value,
  max,
  label,
  axis = 'y',
  tone = 'court',
  index = 0,
  className,
}: {
  value: number
  max: number
  label: string
  axis?: 'x' | 'y'
  tone?: 'court' | 'lime' | 'ink'
  index?: number
  className?: string
}) {
  const reduced = useReducedMotionConfig() ?? false
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0
  const color = { court: 'bg-court', lime: 'bg-lime', ink: 'bg-ink' }[tone]
  const anim = barMotion(axis, reduced, index * 0.05)
  return (
    <div
      role="img"
      aria-label={label}
      className={cn(
        axis === 'y' ? 'flex h-full items-end' : 'h-2.5 w-full rounded-control bg-fill',
        className,
      )}
    >
      <motion.div
        {...anim}
        className={cn('rounded-[3px]', color, axis === 'y' ? 'w-full origin-bottom' : 'h-full origin-left')}
        style={axis === 'y' ? { height: `${pct}%` } : { width: `${pct}%` }}
      />
    </div>
  )
}
