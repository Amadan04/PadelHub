import { useState } from 'react'
import { bandsError, normalizeBands } from '@/features/manager/bands'
import { DAYS, settingsApi, type Band } from '@/features/manager/settings'
import { bandPrice, fmtMin, missingPrice, slotStarts } from '@/features/manager/slots'
import { cn } from '@/lib/cn'
import { BandsEditor } from './BandsEditor'
import { errorText, useHoldWhileDirty, useSettings } from './context'
import { SectionCard } from './parts'

const TONES = ['bg-lime-tint', 'bg-lime', 'bg-court-tint', 'bg-court text-white', 'bg-ink text-white']

/** Pricing: club price bands with a week × slot preview coloured by price (BR-10, BR-11). */
export function PricingSection() {
  const { club, save } = useSettings()
  const [bands, setBands] = useState<Band[]>(() => club.priceBands.map((b) => ({ ...b, days: [...b.days] })))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const dirty = JSON.stringify(normalizeSafe(bands)) !== JSON.stringify(normalizeSafe(club.priceBands))
  useHoldWhileDirty(dirty)
  const problem = bandsError(bands) ?? missingPrice(bands, club.weeklySchedule)
  const prices = [
    ...new Set(club.weeklySchedule.flatMap((e) => slotStarts(e).map((s) => bandPrice(bands, e.day, s)))),
  ]
    .filter((p): p is string => p !== null && !Number.isNaN(Number(p)))
    .sort((a, b) => Number(a) - Number(b))
  const tone = (p: string | null) =>
    p === null ? 'bg-neutral-tint text-danger' : TONES[Math.min(prices.indexOf(p), TONES.length - 1)]

  return (
    <SectionCard
      title="Pricing"
      description="The price of a slot is the band with the latest start at or before it, for that day."
      dirty={dirty && !problem}
      saving={saving}
      error={error ?? (dirty ? problem : null)}
      onSave={async () => {
        setSaving(true)
        setError(null)
        try {
          await save(() => settingsApi.pricing({ version: club.version, priceBands: normalizeBands(bands) }))
        } catch (e) {
          setError(errorText(e))
        } finally {
          setSaving(false)
        }
      }}
    >
      <BandsEditor idPrefix="club" bands={bands} onChange={setBands} />
      <div className="flex flex-col gap-2">
        <h3 className="m-0 text-[13px] font-semibold">Preview</h3>
        <div
          className="relative overflow-x-auto [contain:inline-size]"
          role="region"
          aria-label="Price preview"
          tabIndex={0}
        >
          <table className="border-separate text-[11px] font-semibold" style={{ borderSpacing: 3 }}>
            <caption className="sr-only">Price per slot for each day of the week</caption>
            <tbody>
              {[...club.weeklySchedule]
                .sort((a, b) => a.day - b.day)
                .map((e) => {
                  const starts = slotStarts(e)
                  return (
                    <tr key={e.day}>
                      <th scope="row" className="w-10 pr-1 text-left">
                        {DAYS[e.day]}
                      </th>
                      {starts.length === 0 ? (
                        <td className="text-muted">Closed</td>
                      ) : (
                        starts.map((s) => {
                          const p = bandPrice(bands, e.day, s)
                          return (
                            <td
                              key={s}
                              className={cn('min-w-[56px] rounded-[3px] px-1.5 py-1 text-center', tone(p))}
                              aria-label={`${DAYS[e.day]} ${fmtMin(s)}: ${p ? `BHD ${p}` : 'no price'}`}
                            >
                              <div className="font-mono">{fmtMin(s)}</div>
                              <div>{p ? Number(p).toFixed(3) : '—'}</div>
                            </td>
                          )
                        })
                      )}
                    </tr>
                  )
                })}
            </tbody>
          </table>
        </div>
      </div>
    </SectionCard>
  )
}

function normalizeSafe(bands: Band[]): Band[] {
  try {
    return normalizeBands(bands)
  } catch {
    return bands
  }
}
