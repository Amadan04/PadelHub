import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/cn'

/** Surface card: 1px border, radius 6, card shadow. */
export function Card({
  className,
  flat = false,
  ...rest
}: HTMLAttributes<HTMLDivElement> & { flat?: boolean }) {
  return (
    <div
      className={cn('rounded-card border border-border bg-surface', !flat && 'shadow-card', className)}
      {...rest}
    />
  )
}

/** Initials avatar (circle). */
export function Avatar({
  initials,
  tone = 'fill',
  size = 32,
  label,
  className,
  src,
}: {
  initials: string
  /** a profile picture; the initials show until it loads or when there is none */
  src?: string | null
  tone?: 'fill' | 'court' | 'lime'
  size?: number
  label?: string
  className?: string
}) {
  const bg = { fill: 'bg-fill text-ink', court: 'bg-court text-white', lime: 'bg-lime text-ink' }[tone]
  const font = size >= 38 ? 13 : size >= 30 ? 11 : 10
  return (
    <span
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn('inline-grid flex-none place-items-center rounded-full font-bold', bg, className)}
      style={{ width: size, height: size, fontSize: font }}
    >
      {src ? <img src={src} alt="" className="size-full rounded-full object-cover" /> : initials}
    </span>
  )
}

export type DotTone = 'lime' | 'court' | 'ink' | 'danger' | 'muted' | 'outline'

/** 8px status dot. Always paired with text (colour is never the only signal). */
export function Dot({
  tone = 'ink',
  size = 8,
  className,
}: {
  tone?: DotTone
  size?: number
  className?: string
}) {
  const c = {
    lime: 'bg-lime',
    court: 'bg-court',
    ink: 'bg-ink',
    danger: 'bg-danger',
    muted: 'bg-muted',
    outline: 'border-[1.5px] border-muted',
  }[tone]
  return (
    <span
      aria-hidden="true"
      className={cn('inline-block flex-none rounded-full', c, className)}
      style={{ width: size, height: size }}
    />
  )
}

/** 45° stripes placeholder (club photos until real ones). */
export function StripedPlaceholder({
  label,
  height = 132,
  className,
  children,
}: {
  label?: string
  height?: number | string
  className?: string
  children?: ReactNode
}) {
  return (
    <div className={cn('stripes relative grid place-items-center', className)} style={{ height }}>
      {label && <span className="eyebrow rounded-control bg-surface/85 px-2 py-1 text-muted">{label}</span>}
      {children}
    </div>
  )
}

export function EmptyState({ title, body, action }: { title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-card border border-dashed border-border px-6 py-10 text-center">
      <div className="t-section">{title}</div>
      {body && <p className="m-0 max-w-[40ch] text-muted">{body}</p>}
      {action}
    </div>
  )
}

/** Static skeleton block (no shimmer; nothing to reduce for reduced motion). */
export function Skeleton({ className, height = 16 }: { className?: string; height?: number | string }) {
  return <div aria-hidden="true" className={cn('rounded-control bg-fill', className)} style={{ height }} />
}

/** Lime-tint / court-tint / neutral notice boxes. */
export function Notice({
  tone = 'lime',
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLDivElement> & { tone?: 'lime' | 'court' | 'neutral' | 'danger' }) {
  const c = {
    lime: 'bg-lime-tint text-muted font-medium',
    court: 'bg-court-tint text-court font-semibold',
    neutral: 'bg-neutral-tint text-muted font-semibold',
    danger: 'bg-neutral-tint text-danger font-semibold',
  }[tone]
  return (
    <div className={cn('rounded-control px-[14px] py-3 text-sm leading-[1.45]', c, className)} {...rest}>
      {children}
    </div>
  )
}
