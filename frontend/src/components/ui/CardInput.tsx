import { useState } from 'react'
import { brandOf, digits, formatCardNumber, formatExpiry, validateCard, type CardValue } from '@/lib/card'
import { cn } from '@/lib/cn'
import { FieldShell } from './Field'
import { inputClass } from './styles'

const BRAND_DOT = { visa: 'bg-court', mastercard: 'bg-danger', card: 'bg-muted' } as const

/**
 * Card number (4-4-4-4, Luhn), MM/YY, CVC and name with the right autocomplete hints. Errors show after blur
 * or after a submit attempt (`showErrors`). Card data goes straight to POST /payments/tokens, never stored.
 */
export function CardInput({
  value,
  onChange,
  showErrors = false,
}: {
  value: CardValue
  onChange: (v: CardValue) => void
  showErrors?: boolean
}) {
  const [touched, setTouched] = useState<Partial<Record<keyof CardValue, boolean>>>({})
  const errors = validateCard(value)
  const err = (k: keyof CardValue) => ((showErrors || touched[k]) && errors[k]) || undefined
  const touch = (k: keyof CardValue) => () => setTouched((t) => ({ ...t, [k]: true }))
  const set = (k: keyof CardValue, v: string) => onChange({ ...value, [k]: v })
  const brand = brandOf(value.number)

  return (
    <div className="flex flex-col gap-3">
      <FieldShell label="Card number" error={err('number')}>
        {({ id, describedBy, invalid }) => (
          <div className="relative">
            <input
              id={id}
              inputMode="numeric"
              autoComplete="cc-number"
              placeholder="1234 1234 1234 1234"
              value={value.number}
              onChange={(e) => set('number', formatCardNumber(e.target.value))}
              onBlur={touch('number')}
              aria-describedby={describedBy}
              aria-invalid={invalid || undefined}
              className={cn(inputClass, 'pr-12 font-mono tracking-wider')}
            />
            <span className="absolute top-1/2 right-4 flex -translate-y-1/2 items-center gap-1.5 text-[11px] font-semibold text-muted">
              <span aria-hidden="true" className={cn('size-2.5 rounded-full', BRAND_DOT[brand])} />
              <span className="sr-only">Brand:</span>
              {brand === 'card' ? '' : brand === 'visa' ? 'Visa' : 'MC'}
            </span>
          </div>
        )}
      </FieldShell>
      <div className="grid grid-cols-2 gap-3">
        <FieldShell label="Expiry (MM/YY)" error={err('expiry')}>
          {({ id, describedBy, invalid }) => (
            <input
              id={id}
              inputMode="numeric"
              autoComplete="cc-exp"
              placeholder="MM/YY"
              value={value.expiry}
              onChange={(e) => set('expiry', formatExpiry(e.target.value))}
              onBlur={touch('expiry')}
              aria-describedby={describedBy}
              aria-invalid={invalid || undefined}
              className={cn(inputClass, 'font-mono')}
            />
          )}
        </FieldShell>
        <FieldShell label="CVC" error={err('cvc')}>
          {({ id, describedBy, invalid }) => (
            <input
              id={id}
              inputMode="numeric"
              autoComplete="cc-csc"
              placeholder="123"
              maxLength={4}
              value={value.cvc}
              onChange={(e) => set('cvc', digits(e.target.value).slice(0, 4))}
              onBlur={touch('cvc')}
              aria-describedby={describedBy}
              aria-invalid={invalid || undefined}
              className={cn(inputClass, 'font-mono')}
            />
          )}
        </FieldShell>
      </div>
      <FieldShell label="Name on card" error={err('name')}>
        {({ id, describedBy, invalid }) => (
          <input
            id={id}
            autoComplete="cc-name"
            value={value.name}
            onChange={(e) => set('name', e.target.value.slice(0, 80))}
            onBlur={touch('name')}
            aria-describedby={describedBy}
            aria-invalid={invalid || undefined}
            className={inputClass}
          />
        )}
      </FieldShell>
    </div>
  )
}
