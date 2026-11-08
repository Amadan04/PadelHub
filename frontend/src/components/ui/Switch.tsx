import { useId } from 'react'
import { cn } from '@/lib/cn'

/** Settings row with a 46×28 switch (Me screen). The whole row is the control; state is announced. */
export function SwitchRow({
  label,
  description,
  checked,
  onChange,
  disabled,
}: {
  label: string
  description?: string
  checked: boolean
  onChange: (v: boolean) => void
  disabled?: boolean
}) {
  const id = useId()
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-labelledby={`${id}-l`}
      aria-describedby={description ? `${id}-d` : undefined}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-4 py-3.5 text-left disabled:opacity-60"
    >
      <span>
        <span id={`${id}-l`} className="block text-[15px] font-semibold">
          {label}
        </span>
        {description && (
          <span id={`${id}-d`} className="block text-xs font-medium text-muted">
            {description}
          </span>
        )}
      </span>
      <span
        aria-hidden="true"
        className={cn(
          'flex h-7 w-[46px] flex-none rounded-control p-[3px] transition-colors',
          checked ? 'justify-end bg-court' : 'justify-start bg-border',
        )}
      >
        <span className="size-[22px] rounded-full bg-white" />
      </span>
    </button>
  )
}
