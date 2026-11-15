import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import type { ApiError } from '@/api/client'
import { usePageTitle } from '@/app/usePageTitle'
import { Button, Dot, KpiTile, Notice, Skeleton } from '@/components/ui'
import { Sheet } from '@/components/ui/Sheet'
import { CourtCanvas } from '@/components/three/CourtCanvas'
import type { CourtState } from '@/components/three/courtSpec'
import { useToday, type CellStatus, type Flag, type Today } from '@/features/manager/api'
import { cn } from '@/lib/cn'
import { bahrainYmd } from '@/lib/time'
import { ClubStatusBanner, ManagerHeader } from './ManagerHeader'
import { StatusSheet } from './StatusSheet'
import { WalkInSheet, type WalkInTarget } from './WalkInSheet'

const DOT: Record<CellStatus, 'lime' | 'court' | 'ink' | 'danger'> = {
  booked: 'lime',
  checked_in: 'court',
  completed: 'ink',
  no_show: 'danger',
}

function DateButton({
  date,
  label,
  onChange,
}: {
  date: string
  label: string
  onChange: (d: string) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <span className="relative inline-flex">
      <button
        type="button"
        className="eyebrow text-muted underline-offset-4 hover:underline"
        aria-label={`${label}. Change date`}
        onClick={() => {
          const el = input.current
          if (!el) return
          try {
            el.showPicker()
          } catch {
            el.focus()
          }
        }}
      >
        {label}
      </button>
      <input
        ref={input}
        type="date"
        aria-label="Schedule date"
        value={date}
        onChange={(e) => e.target.value && onChange(e.target.value)}
        className="pointer-events-none absolute inset-0 opacity-0"
        tabIndex={-1}
      />
    </span>
  )
}

function Schedule({
  t,
  onBooking,
  onEmpty,
}: {
  t: Today
  onBooking: (id: string) => void
  onEmpty: (target: WalkInTarget) => void
}) {
  const box = useRef<HTMLDivElement>(null)
  // open on the current slot (or the first booking), not on the morning's empty past columns
  const focusCol = (() => {
    const now = Date.now()
    const live = t.slots.findIndex((s) => Date.parse(s.end) > now)
    const firstBooked = t.slots.findIndex((_, j) => t.cells.some((row) => row[j]?.kind === 'booking'))
    if (live >= 0 && (firstBooked < 0 || firstBooked > live)) return live
    return Math.max(0, firstBooked)
  })()
  useEffect(() => {
    const el = box.current
    const th = el?.querySelectorAll<HTMLElement>('thead th')[focusCol + 1]
    if (el && th) el.scrollLeft = Math.max(0, th.offsetLeft - 82)
  }, [t.date, focusCol])
  if (t.slots.length === 0)
    return <p className="m-0 text-sm font-medium text-muted">The club is closed on this day.</p>
  return (
    <div ref={box} className="relative -mx-1 overflow-x-auto px-1 pb-1 [contain:inline-size]">
      <table
        className="w-full table-fixed border-separate"
        style={{ borderSpacing: 6, minWidth: 76 + t.slots.length * 118 }}
        aria-label={`Schedule for ${t.dateLabel}`}
      >
        <thead>
          <tr>
            <th scope="col" className="sticky left-0 z-[1] w-[76px] bg-surface">
              <span className="sr-only">Court</span>
            </th>
            {t.slots.map((s) => (
              <th
                scope="col"
                key={s.start}
                className="px-1.5 py-1 text-left text-xs font-semibold text-muted"
              >
                {s.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {t.courts.map((c, i) => (
            <tr key={c.id}>
              <th
                scope="row"
                className="sticky left-0 z-[1] bg-surface pr-1 text-left text-[13px] font-semibold"
              >
                Court {c.number}
              </th>
              {t.cells[i]!.map((cell, j) => {
                const slot = t.slots[j]!
                if (cell.kind === 'booking')
                  return (
                    <td key={slot.start} className="p-0">
                      <button
                        type="button"
                        onClick={() => onBooking(cell.bookingId)}
                        aria-label={`Court ${c.number}, ${slot.label}, ${cell.label}, ${cell.statusLabel}${cell.flagged ? ', flagged for no-shows' : ''}`}
                        className="flex h-[62px] w-full flex-col justify-between rounded-[3px] border border-border bg-bg p-2 text-left hover:border-court"
                      >
                        <span className="flex w-full items-center gap-1 truncate text-xs font-semibold">
                          {cell.flagged && <Dot tone="danger" size={6} />}
                          <span className="truncate">{cell.label}</span>
                        </span>{' '}
                        <span className="flex items-center gap-[5px] text-[11px] font-semibold text-muted">
                          <Dot tone={DOT[cell.status]} size={7} />
                          {cell.statusLabel}
                        </span>
                      </button>
                    </td>
                  )
                if (cell.kind === 'free')
                  return (
                    <td key={slot.start} className="p-0">
                      <button
                        type="button"
                        onClick={() =>
                          onEmpty({
                            courtId: c.id,
                            courtNumber: c.number,
                            slotStart: slot.start,
                            range: slot.range,
                          })
                        }
                        aria-label={`Add a walk-in on Court ${c.number} at ${slot.label}`}
                        className="h-[62px] w-full rounded-[3px] border border-dashed border-border text-lg font-semibold text-muted hover:bg-court-tint hover:text-court"
                      >
                        +
                      </button>
                    </td>
                  )
                return (
                  <td key={slot.start} className="p-0">
                    <div
                      className={cn(
                        'grid h-[62px] place-items-center rounded-[3px] text-[11px] font-semibold text-muted',
                        cell.kind === 'blocked' && 'bg-fill',
                      )}
                    >
                      {cell.kind === 'blocked' ? 'Maintenance' : <span className="sr-only">No booking</span>}
                    </div>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function TodayPage() {
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const date = params.get('date') ?? bahrainYmd()
  const q = useToday(date)
  const t = q.data
  const [bookingId, setBookingId] = useState<string | null>(null)
  const [walkIn, setWalkIn] = useState<WalkInTarget | null>(null)
  const [history, setHistory] = useState<Flag | null>(null)
  usePageTitle('Today')

  const courtStates: CourtState[] = t
    ? t.courts.map((c) => (t.inPlay.includes(c.number) ? 'booked' : 'free'))
    : []

  return (
    <div className="page flex flex-col gap-[18px] !pt-4" style={{ maxWidth: 1160 }}>
      <ManagerHeader
        tab="today"
        title="Today"
        eyebrow={
          t ? (
            <DateButton
              date={date}
              label={`${t.club.name} · ${t.dateLabel}`}
              onChange={(d) => setParams(d === bahrainYmd() ? {} : { date: d }, { replace: true })}
            />
          ) : (
            ' '
          )
        }
      />
      {q.isPending && <Skeleton height={280} />}
      {q.isError && (
        <Notice tone="danger" className="flex items-center gap-3">
          <span className="flex-1">{(q.error as ApiError).message}</span>
          <Button size="sm" variant="ghost" onClick={() => void q.refetch()}>
            Retry
          </Button>
        </Notice>
      )}
      {t && (
        <>
          <ClubStatusBanner
            status={t.club.status}
            rejection={t.club.rejection}
            onFix={() => navigate('/manager/club/profile')}
          />
          <div
            className="grid gap-4"
            style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))' }}
          >
            <div className="relative h-[280px] overflow-hidden rounded-card border border-border bg-surface">
              {t.courts.length > 0 && (
                <CourtCanvas
                  mode="picker"
                  courtStates={courtStates}
                  selected={null}
                  bookedText="In play"
                  className="absolute inset-0"
                  summary={`Live now: ${t.inPlay.length} of ${t.courts.length} courts in play.`}
                />
              )}
              <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-2 rounded-control bg-surface px-3 py-[7px] text-xs font-semibold whitespace-nowrap">
                <Dot tone="lime" />
                Live now · {t.inPlay.length} of {t.courts.length} courts in play
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <KpiTile label="Bookings today" value={String(t.kpis.bookings)} />
              <KpiTile label="Checked in" value={String(t.kpis.checkedIn)} />
              <KpiTile label="Completed" value={String(t.kpis.completed)} />
              <KpiTile label="No-shows" value={String(t.kpis.noShows)} />
            </div>
          </div>

          {t.flags.map((f) => (
            <div
              key={f.userId}
              className="flex flex-wrap items-center gap-3 rounded-card bg-fill px-4 py-3.5"
            >
              <Dot tone="danger" />
              <div className="min-w-[200px] flex-1 text-sm font-semibold">{f.message}</div>
              <Button
                size="sm"
                variant="ghost"
                className="!border-transparent text-court"
                onClick={() => setHistory(f)}
              >
                View history
              </Button>
            </div>
          ))}

          <section
            aria-labelledby="schedule-h"
            className="flex flex-col gap-3 rounded-card border border-border bg-surface p-[18px]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <h2 id="schedule-h" className="t-section m-0">
                {t.isToday ? "Today's schedule" : `Schedule · ${t.dateLabel}`}
              </h2>
              <div className="text-xs font-medium text-muted">
                Tap a booking to check in · tap an empty slot for a walk-in
              </div>
            </div>
            <Schedule t={t} onBooking={setBookingId} onEmpty={setWalkIn} />
          </section>
        </>
      )}

      <StatusSheet bookingId={bookingId} onClose={() => setBookingId(null)} />
      <WalkInSheet target={walkIn} onClose={() => setWalkIn(null)} />
      <Sheet
        open={history !== null}
        onOpenChange={(o) => !o && setHistory(null)}
        eyebrow="No-show history"
        title={history?.name ?? ''}
        description="No-shows at your club in the last 60 days."
      >
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {history?.noShowLabels.map((d, i) => (
            <li key={`${d}-${i}`} className="flex items-center gap-2 text-sm font-medium">
              <Dot tone="danger" size={7} />
              {d}
            </li>
          ))}
        </ul>
      </Sheet>
    </div>
  )
}
