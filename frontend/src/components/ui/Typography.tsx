import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { formatBhd, filsToStr } from '@/lib/money'

type Tag = 'h1' | 'h2' | 'h3' | 'div' | 'p' | 'span'
type DisplaySize = 'hero' | 'confirm' | 'h1' | 'club-h1' | 'section' | 'admin-card' | 'sheet' | 'profile'

/** Archivo 800 condensed uppercase. Text stays normal case in the DOM for screen readers. */
export function Display({
  as: As = 'h1',
  size = 'h1',
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLHeadingElement> & { as?: Tag; size?: DisplaySize; children: ReactNode }) {
  return (
    <As className={cn(`t-${size} m-0`, className)} {...rest}>
      {children}
    </As>
  )
}

export function Eyebrow({
  tone = 'muted',
  dot,
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLDivElement> & { tone?: 'muted' | 'court' | 'ink' | 'danger'; dot?: 'court' | 'lime' }) {
  const color = { muted: 'text-muted', court: 'text-court', ink: 'text-ink', danger: 'text-danger' }[tone]
  return (
    <div className={cn('eyebrow flex items-center gap-2', color, className)} {...rest}>
      {dot && (
        <span
          aria-hidden="true"
          className={cn('size-2 rounded-full', dot === 'court' ? 'bg-court' : 'bg-lime')}
        />
      )}
      {children}
    </div>
  )
}

/** Money in fils → "BHD 12.000" (or "12.000" with `bare`), mono tabular. */
export function Money({
  fils,
  bare = false,
  className,
}: {
  fils: number
  bare?: boolean
  className?: string
}) {
  return <span className={cn('money', className)}>{bare ? filsToStr(fils) : formatBhd(fils)}</span>
}

/** Booking code, e.g. PH-3XR8 */
export function Code({ children, className }: { children: string; className?: string }) {
  return <span className={cn('code', className)}>{children}</span>
}
