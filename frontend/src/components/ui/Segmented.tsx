import * as ToggleGroup from '@radix-ui/react-toggle-group'
import { cn } from '@/lib/cn'

export interface SegmentedOption<T extends string> {
  value: T
  label: string
}

/** Segmented control on Radix ToggleGroup: track `fill`, selected `surface` + shadow (Log in/Register, tabs). */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
  className,
}: {
  value: T
  onChange: (v: T) => void
  options: SegmentedOption<T>[]
  label: string
  className?: string
}) {
  return (
    <ToggleGroup.Root
      type="single"
      value={value}
      onValueChange={(v) => v && onChange(v as T)}
      aria-label={label}
      className={cn('flex gap-1 rounded-control bg-fill p-1', className)}
    >
      {options.map((o) => (
        <ToggleGroup.Item
          key={o.value}
          value={o.value}
          className={cn(
            'min-h-10 flex-1 rounded-[3px] px-3 py-2 text-sm whitespace-nowrap transition-colors',
            'data-[state=on]:bg-surface data-[state=on]:font-semibold data-[state=on]:shadow-segment',
            'data-[state=off]:font-medium data-[state=off]:text-muted',
          )}
        >
          {o.label}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  )
}
