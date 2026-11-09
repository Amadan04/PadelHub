import {
  forwardRef,
  useId,
  type ChangeEvent,
  type InputHTMLAttributes,
  type ReactNode,
  type TextareaHTMLAttributes,
} from 'react'
import { cn } from '@/lib/cn'
import { localPhone } from '@/lib/phone'
import { inputClass } from './styles'

interface FieldShellProps {
  label: string
  hint?: ReactNode
  error?: string
  hideLabel?: boolean
  children: (ids: { id: string; describedBy?: string; invalid: boolean }) => ReactNode
}

/** Label + control + hint + error, wired with aria-describedby (RHF passes `error`). */
export function FieldShell({ label, hint, error, hideLabel, children }: FieldShellProps) {
  const id = useId()
  const hintId = hint ? `${id}-hint` : undefined
  const errId = error ? `${id}-err` : undefined
  const describedBy = [hintId, errId].filter(Boolean).join(' ') || undefined
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className={cn('text-[13px] font-semibold', hideLabel && 'sr-only')}>
        {label}
      </label>
      {children({ id, describedBy, invalid: Boolean(error) })}
      {hint && !error && (
        <div id={hintId} className="text-[13px] text-muted">
          {hint}
        </div>
      )}
      {error && (
        <div id={errId} role="alert" className="text-[13px] font-semibold text-danger">
          {error}
        </div>
      )}
    </div>
  )
}

export interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  hint?: ReactNode
  error?: string
  hideLabel?: boolean
}

export const Field = forwardRef<HTMLInputElement, FieldProps>(function Field(
  { label, hint, error, hideLabel, className, ...rest },
  ref,
) {
  return (
    <FieldShell label={label} hint={hint} error={error} hideLabel={hideLabel}>
      {({ id, describedBy, invalid }) => (
        <input
          ref={ref}
          id={id}
          aria-describedby={describedBy}
          aria-invalid={invalid || undefined}
          className={cn(inputClass, className)}
          {...rest}
        />
      )}
    </FieldShell>
  )
})

export interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string
  hint?: ReactNode
  error?: string
  hideLabel?: boolean
}

export const TextArea = forwardRef<HTMLTextAreaElement, TextAreaProps>(function TextArea(
  { label, hint, error, hideLabel, className, ...rest },
  ref,
) {
  return (
    <FieldShell label={label} hint={hint} error={error} hideLabel={hideLabel}>
      {({ id, describedBy, invalid }) => (
        <textarea
          ref={ref}
          id={id}
          aria-describedby={describedBy}
          aria-invalid={invalid || undefined}
          className={cn(inputClass, 'min-h-28 resize-y leading-normal', className)}
          {...rest}
        />
      )}
    </FieldShell>
  )
})

/** Bahrain mobile: fixed +973 prefix + 8 digits. `value`/`onChange` carry the 8 digits only. */
export const PhoneInput = forwardRef<HTMLInputElement, Omit<FieldProps, 'type'>>(function PhoneInput(
  { label, hint, error, hideLabel, className, onChange, ...rest },
  ref,
) {
  // autocomplete="tel" (the only phone token the HTML validator accepts here) may fill "+973 3333 4444":
  // keep digits, drop the country code, so the field always holds the 8-digit local number.
  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const el = e.currentTarget
    if (/\D/.test(el.value) || el.value.length > 8) el.value = localPhone(el.value)
    onChange?.(e)
  }
  return (
    <FieldShell label={label} hint={hint} error={error} hideLabel={hideLabel}>
      {({ id, describedBy, invalid }) => (
        <div className="flex gap-2">
          <span
            className="grid min-h-11 flex-none place-items-center rounded-control border border-border-strong bg-bg px-[14px] text-[15px] font-semibold"
            aria-hidden="true"
          >
            +973
          </span>
          <input
            ref={ref}
            id={id}
            type="tel"
            inputMode="numeric"
            autoComplete="tel"
            pattern="[0-9]{8}"
            aria-describedby={describedBy}
            aria-invalid={invalid || undefined}
            className={cn(inputClass, 'min-w-0 flex-1', className)}
            {...rest}
            onChange={handleChange}
          />
        </div>
      )}
    </FieldShell>
  )
})
