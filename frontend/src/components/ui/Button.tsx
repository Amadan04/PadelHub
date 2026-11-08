import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

export type ButtonVariant = 'primary' | 'secondary' | 'dark' | 'ghost' | 'danger' | 'danger-text' | 'link'
export type ButtonSize = 'sm' | 'md' | 'lg'

const VARIANT: Record<ButtonVariant, string> = {
  primary: 'bg-lime text-ink border border-lime',
  secondary: 'bg-court text-white border border-court',
  dark: 'bg-ink text-white border border-ink',
  ghost: 'bg-surface text-ink border border-border hover:bg-bg',
  danger: 'bg-danger text-white border border-danger',
  'danger-text': 'bg-transparent text-danger border border-transparent',
  link: 'bg-transparent text-court border border-transparent underline-offset-4 hover:underline !min-h-0 !px-0',
}

const SIZE: Record<ButtonSize, string> = {
  sm: 'min-h-11 px-[14px] py-[9px] text-[13px]',
  md: 'min-h-11 px-4 py-[11px] text-[15px]',
  lg: 'min-h-[52px] px-4 py-[14px] text-base',
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
  block?: boolean
}

/** Radius 4, min touch target 44×44 (spec/06 Button). `loading` keeps the label width and sets aria-busy. */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'primary',
    size = 'md',
    loading = false,
    block = false,
    className,
    disabled,
    children,
    type,
    ...rest
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type ?? 'button'}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-control font-semibold leading-tight whitespace-nowrap',
        'transition-[filter,background-color] duration-150 disabled:cursor-not-allowed disabled:opacity-50',
        'enabled:active:brightness-95',
        VARIANT[variant],
        SIZE[size],
        block && 'w-full',
        className,
      )}
      {...rest}
    >
      {loading ? (
        <span className="relative inline-flex items-center">
          <span className="invisible">{children}</span>
          <span className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
            <span className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none" />
          </span>
        </span>
      ) : (
        children
      )}
    </button>
  )
})
