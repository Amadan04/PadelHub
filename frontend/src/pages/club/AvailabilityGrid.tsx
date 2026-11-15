import { useRef, useState, type KeyboardEvent } from 'react'
import type { Availability } from '@/features/clubs/api'
import { cn } from '@/lib/cn'
import { formatBhd, parseBhd } from '@/lib/money'
import { hhmm } from '@/lib/time'

/**
 * Courts × slots grid as an ARIA grid (spec/06 accessibility): one tab stop, arrow keys move, Enter/Space
 * picks. Free cells show the price, taken cells are striped "Taken", the current pick is lime "Yours".
 * Past slots are hidden; the first column sticks while the grid scrolls sideways.
 */
export function AvailabilityGrid({
  data,
  slotIdx,
  selected,
  onPick,
}: {
  data: Availability
  /** indexes into data.slots that are shown (past hidden) */
  slotIdx: number[]
  selected: { slot: number; court: number } | null
  onPick: (slot: number, court: number) => void
}) {
  const [focus, setFocus] = useState<{ r: number; c: number }>({ r: 0, c: 0 })
  const cells = useRef<Map<string, HTMLButtonElement>>(new Map())
  const rows = data.courts.length
  const cols = slotIdx.length
  // the grid can shrink (another date, slots passing); keep the single tab stop inside it
  const fr = Math.min(focus.r, Math.max(0, rows - 1))
  const fc = Math.min(focus.c, Math.max(0, cols - 1))

  const move = (r: number, c: number) => {
    const nr = Math.max(0, Math.min(rows - 1, r))
    const nc = Math.max(0, Math.min(cols - 1, c))
    setFocus({ r: nr, c: nc })
    cells.current.get(`${nr}:${nc}`)?.focus()
  }
  const onKey = (e: KeyboardEvent, r: number, c: number) => {
    const map: Record<string, [number, number]> = {
      ArrowRight: [r, c + 1],
      ArrowLeft: [r, c - 1],
      ArrowDown: [r + 1, c],
      ArrowUp: [r - 1, c],
      Home: [r, 0],
      End: [r, cols - 1],
    }
    const to = map[e.key]
    if (to) {
      e.preventDefault()
      move(to[0], to[1])
    }
  }

  return (
    <div className="overflow-x-auto">
      <div
        role="grid"
        aria-label="Availability by court and time"
        aria-rowcount={rows + 1}
        aria-colcount={cols + 1}
        className="grid min-w-[520px] gap-1.5"
        style={{ gridTemplateColumns: `84px repeat(${cols}, minmax(64px, 1fr))` }}
      >
        <div role="row" className="contents">
          <div role="columnheader" className="sticky left-0 z-[1] bg-surface">
            <span className="sr-only">Court</span>
          </div>
          {slotIdx.map((j) => (
            <div key={j} role="columnheader" className="py-1 text-center text-xs font-semibold text-muted">
              {hhmm(data.slots[j]!.start)}
            </div>
          ))}
        </div>
        {data.courts.map((court, r) => (
          <div key={court.id} role="row" className="contents">
            <div
              role="rowheader"
              className="sticky left-0 z-[1] flex items-center bg-surface text-[13px] font-semibold"
            >
              Court {court.number}
            </div>
            {slotIdx.map((j, c) => {
              const cell = data.cells[r]?.[j]
              const status = cell?.status ?? 'closed'
              const isSel = selected?.slot === j && selected.court === r
              const price = cell ? formatBhd(parseBhd(cell.price)) : ''
              const t = hhmm(data.slots[j]!.start)
              const label =
                status === 'free'
                  ? `Court ${court.number}, ${t}, ${isSel ? 'Yours, selected' : 'free'}, ${price}`
                  : status === 'mine'
                    ? `Court ${court.number}, ${t}, Booked, your booking`
                    : `Court ${court.number}, ${t}, ${status === 'closed' ? 'not open yet' : 'taken'}`
              return (
                <div key={j} role="gridcell" aria-selected={isSel}>
                  <button
                    ref={(el) => {
                      if (el) cells.current.set(`${r}:${c}`, el)
                      else cells.current.delete(`${r}:${c}`)
                    }}
                    type="button"
                    tabIndex={fr === r && fc === c ? 0 : -1}
                    aria-label={label}
                    onFocus={() => setFocus({ r, c })}
                    onKeyDown={(e) => onKey(e, r, c)}
                    onClick={() => onPick(j, r)}
                    className={cn(
                      'h-10 w-full rounded-cell text-xs',
                      isSel
                        ? 'bg-lime font-bold text-ink'
                        : status === 'free'
                          ? 'bg-court-tint font-semibold text-court hover:bg-court hover:text-white'
                          : status === 'mine'
                            ? 'bg-court-deep font-bold text-white'
                            : 'font-medium text-muted',
                    )}
                    style={
                      !isSel && status !== 'free' && status !== 'mine'
                        ? {
                            background:
                              'repeating-linear-gradient(135deg, var(--color-fill) 0 6px, var(--color-bg) 6px 12px)',
                          }
                        : undefined
                    }
                  >
                    {isSel
                      ? 'Yours'
                      : status === 'free'
                        ? cell?.price
                        : status === 'mine'
                          ? 'Booked'
                          : status === 'closed'
                            ? '–'
                            : 'Taken'}
                  </button>
                </div>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}
