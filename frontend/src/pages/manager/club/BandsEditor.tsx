import { Button } from '@/components/ui'
import { inputClass } from '@/components/ui/styles'
import { PRICE_RE } from '@/features/manager/bands'
import { DAYS, type Band } from '@/features/manager/settings'
import { cn } from '@/lib/cn'

/** Price bands table: Days (multi-chip Sun–Sat), From (time), Price (BHD, 3 dp). */
export function BandsEditor({
  bands,
  onChange,
  idPrefix,
}: {
  bands: Band[]
  onChange: (b: Band[]) => void
  idPrefix: string
}) {
  const set = (i: number, patch: Partial<Band>) =>
    onChange(bands.map((b, j) => (j === i ? { ...b, ...patch } : b)))
  return (
    <div className="flex flex-col gap-3">
      {bands.map((b, i) => (
        <fieldset key={i} className="m-0 flex flex-col gap-2.5 rounded-control border border-border p-3">
          <legend className="px-1 text-xs font-semibold text-muted">Band {i + 1}</legend>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label={`Band ${i + 1} days`}>
            {DAYS.map((d, k) => {
              const on = b.days.includes(k)
              return (
                <button
                  key={d}
                  type="button"
                  aria-pressed={on}
                  onClick={() => set(i, { days: on ? b.days.filter((x) => x !== k) : [...b.days, k] })}
                  className={cn(
                    'min-h-9 min-w-11 rounded-control border px-2 text-[13px]',
                    on
                      ? 'border-ink bg-ink font-semibold text-white'
                      : 'border-border bg-surface font-medium',
                  )}
                >
                  {d}
                </button>
              )
            })}
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <label
              className="flex flex-col gap-1 text-[13px] font-semibold"
              htmlFor={`${idPrefix}-from-${i}`}
            >
              From
              <input
                id={`${idPrefix}-from-${i}`}
                type="time"
                value={b.from}
                onChange={(e) => set(i, { from: e.target.value })}
                className={cn(inputClass, 'w-[130px]')}
              />
            </label>
            <label
              className="flex flex-col gap-1 text-[13px] font-semibold"
              htmlFor={`${idPrefix}-price-${i}`}
            >
              Price (BHD)
              <input
                id={`${idPrefix}-price-${i}`}
                inputMode="decimal"
                value={b.price}
                placeholder="14.000"
                aria-invalid={b.price !== '' && !PRICE_RE.test(b.price) ? true : undefined}
                onChange={(e) => set(i, { price: e.target.value.replace(/[^\d.]/g, '') })}
                className={cn(inputClass, 'w-[130px] font-mono')}
              />
            </label>
            {bands.length > 1 && (
              <Button
                type="button"
                size="sm"
                variant="danger-text"
                onClick={() => onChange(bands.filter((_, j) => j !== i))}
                aria-label={`Remove band ${i + 1}`}
              >
                Remove
              </Button>
            )}
          </div>
        </fieldset>
      ))}
      <Button
        type="button"
        size="sm"
        variant="ghost"
        className="self-start"
        onClick={() => onChange([...bands, { days: [0, 1, 2, 3, 4, 5, 6], from: '20:30', price: '' }])}
      >
        Add band
      </Button>
    </div>
  )
}
