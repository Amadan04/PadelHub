import { useNavigate } from 'react-router-dom'
import { shortClubName, useGlance, type GlanceCell } from '@/features/play/api'
import { cn } from '@/lib/cn'
import { bahrainYmd, dayLabel } from '@/lib/time'

const LEGEND = [
  ['Full', 'bg-neutral-tint'],
  ['1–2', 'bg-court-mist'],
  ['3+', 'bg-court'],
] as const

function title(date: string, firstColumn: string | undefined): string {
  if (date !== bahrainYmd()) return `${dayLabel(date)} at a glance`
  return (firstColumn ?? '') >= '15:00' ? 'Tonight at a glance' : 'Today at a glance'
}

/**
 * "Tonight at a glance" (design_update_play_tab §4, P-29): free courts per club for six slots around the chosen
 * time, from the same availability as the club page. Tapping a cell picks that time and opens the club there.
 */
export function Heatmap({
  date,
  time,
  onPickTime,
}: {
  date: string
  time: string
  onPickTime: (time: string) => void
}) {
  const navigate = useNavigate()
  const glance = useGlance(date, time).data
  if (!glance || glance.rows.length === 0) return null
  const open = (slug: string, cell?: GlanceCell, column?: string) => {
    if (column) onPickTime(column)
    const slot = cell?.start ? `&slot=${encodeURIComponent(cell.start)}` : ''
    navigate(`/clubs/${slug}?date=${date}${slot}`, { state: { t: 'fwd' } })
  }
  return (
    <section
      aria-labelledby="glance-h"
      className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4"
      data-testid="heatmap"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2.5">
        <h2 id="glance-h" className="t-section m-0">
          {title(date, glance.columns[0])}
        </h2>
        <div className="flex items-center gap-2.5 text-[11px] font-semibold text-muted" aria-hidden="true">
          {LEGEND.map(([label, bg]) => (
            <span key={label} className="flex items-center gap-1">
              <span className={cn('size-2.5 rounded-[2px]', bg)} />
              {label}
            </span>
          ))}
        </div>
      </div>
      <div className="-mx-1 overflow-x-auto px-1">
        <table className="w-full min-w-[340px] table-fixed border-separate border-spacing-1">
          <caption className="sr-only">
            Free courts per club and time. Full means no court is free; a dash means closed or already
            started.
          </caption>
          <colgroup>
            <col className="w-[26%]" />
          </colgroup>
          <thead>
            <tr>
              <td />
              {glance.columns.map((col) => (
                <th
                  key={col}
                  scope="col"
                  aria-current={col === glance.selected ? 'time' : undefined}
                  className={cn(
                    'rounded-cell py-[3px] text-center text-[11px]',
                    col === glance.selected ? 'bg-lime font-extrabold text-ink' : 'font-semibold text-muted',
                  )}
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {glance.rows.map((r) => (
              <tr key={r.clubId}>
                <th scope="row" className="p-0 text-left font-normal">
                  <button
                    type="button"
                    onClick={() => open(r.slug)}
                    title={r.name}
                    className="block w-full truncate text-left text-xs font-bold text-ink hover:underline"
                  >
                    {shortClubName(r.name)}
                  </button>
                </th>
                {r.cells.map((cell, j) => {
                  const col = glance.columns[j]!
                  const free = cell.free
                  if (free === null || !cell.start) {
                    return (
                      <td key={col} className="p-0">
                        <span
                          className="grid h-[34px] place-items-center rounded-cell bg-neutral-tint text-[10px] font-semibold text-muted"
                          aria-label={`${r.name} at ${col}: not bookable`}
                        >
                          –
                        </span>
                      </td>
                    )
                  }
                  return (
                    <td key={col} className="p-0">
                      <button
                        type="button"
                        onClick={() => open(r.slug, cell, col)}
                        aria-label={`${r.name} at ${col}: ${free === 0 ? 'full' : `${free} court${free === 1 ? '' : 's'} free`}`}
                        className={cn(
                          'h-[34px] w-full rounded-cell transition-colors',
                          free === 0 && 'bg-neutral-tint text-[10px] font-semibold text-muted',
                          free > 0 &&
                            free < 3 &&
                            'bg-court-mist text-[13px] font-extrabold text-ink hover:bg-lime',
                          free >= 3 &&
                            'bg-court text-[13px] font-extrabold text-white hover:bg-lime hover:text-ink',
                        )}
                      >
                        {free === 0 ? 'Full' : free}
                      </button>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="m-0 text-xs font-medium text-muted">
        Free courts per club and time. Tap a cell to jump straight into that club.
      </p>
    </section>
  )
}
