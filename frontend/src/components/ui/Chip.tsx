import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/cn'

export type ChipTone =
  | 'neutral'
  | 'selected-ink'
  | 'selected-lime'
  | 'selected-court'
  | 'status-court'
  | 'status-neutral'
  | 'danger'

const TONE: Record<ChipTone, string> = {
  neutral: 'bg-surface text-ink border-border font-medium',
  'selected-ink': 'bg-ink text-white border-ink font-semibold',
  'selected-lime': 'bg-lime text-ink border-lime font-bold',
  'selected-court': 'bg-court text-white border-court font-semibold',
  'status-court': 'bg-court-tint text-court border-court-tint font-semibold',
  'status-neutral': 'bg-neutral-tint text-muted border-neutral-tint font-semibold',
  danger: 'bg-neutral-tint text-danger border-neutral-tint font-semibold',
}

const BASE =
  'inline-flex items-center gap-1.5 rounded-control border px-[14px] py-[9px] text-[13px] leading-tight whitespace-nowrap'

/** Interactive chip (filters, time chips, court chips). Selected state also changes weight, never colour alone. */
export function ChipButton({
  tone = 'neutral',
  pressed,
  className,
  children,
  type,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: ChipTone; pressed?: boolean; children: ReactNode }) {
  return (
    <button
      type={type ?? 'button'}
      aria-pressed={pressed}
      className={cn(BASE, 'min-h-11 disabled:cursor-not-allowed disabled:opacity-60', TONE[tone], className)}
      {...rest}
    >
      {tone === 'selected-lime' && <span aria-hidden="true">✓</span>}
      {children}
    </button>
  )
}

/** Static chip/badge (status, amenities, "Paid"). */
export function Chip({
  tone = 'neutral',
  small = false,
  className,
  children,
  ...rest
}: HTMLAttributes<HTMLSpanElement> & { tone?: ChipTone; small?: boolean }) {
  return (
    <span
      className={cn(BASE, small && '!px-[9px] !py-1 !text-[11px] font-bold', TONE[tone], className)}
      {...rest}
    >
      {children}
    </span>
  )
}

/** "Owes" marker: dashed muted border. */
export function OwesChip({ children = 'Owes' }: { children?: ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-control border border-dashed border-muted px-2 py-[3px] text-[11px] font-semibold text-muted">
      {children}
    </span>
  )
}
