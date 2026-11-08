import { cn } from '@/lib/cn'

/** Text input look: 44px, radius 4, border-strong (WCAG 1.4.11), danger border when invalid. */
export const inputClass = cn(
  'w-full min-h-11 rounded-control border border-border-strong bg-surface px-4 py-[13px] text-[15px] font-medium text-ink',
  'placeholder:text-muted aria-[invalid=true]:border-danger',
)
