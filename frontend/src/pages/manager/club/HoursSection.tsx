import { useState } from 'react'
import { ApiError } from '@/api/client'
import { inputClass } from '@/components/ui/styles'
import { DAYS, settingsApi, type ConflictBooking, type DayEntry } from '@/features/manager/settings'
import { dayError, firstSlotOptions, previewLine, toMin } from '@/features/manager/slots'
import { cn } from '@/lib/cn'
import { errorText, useHoldWhileDirty, useSettings } from './context'
import { ConflictBookingsSheet, SectionCard } from './parts'

interface Row {
  day: number
  closed: boolean
  open: string
  close: string
  firstSlot: string
}

const DEFAULT = { open: '16:00', close: '01:00', firstSlot: '16:00' }

function draftOf(week: DayEntry[]): Row[] {
  return DAYS.map((_, day) => {
    const e = week.find((x) => x.day === day)
    return {
      day,
      closed: e?.closed ?? true,
      open: e?.open ?? DEFAULT.open,
      close: e?.close ?? DEFAULT.close,
      firstSlot: e?.firstSlot ?? e?.open ?? DEFAULT.firstSlot,
    }
  })
}

function payload(d: Row[]) {
  return d.map((e) =>
    e.closed
      ? { day: e.day, closed: true }
      : { day: e.day, closed: false, open: e.open, close: e.close, firstSlot: e.firstSlot },
  )
}

/** Hours & slots: 7 rows (Sun → Sat) with a live slot preview per day; BR-07 conflicts list the bookings. */
export function HoursSection() {
  const { club, save } = useSettings()
  const [d, setD] = useState(() => draftOf(club.weeklySchedule))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [conflicts, setConflicts] = useState<ConflictBooking[] | null>(null)
  const dirty = JSON.stringify(payload(d)) !== JSON.stringify(payload(draftOf(club.weeklySchedule)))
  useHoldWhileDirty(dirty)
  const invalid = d.some((e) => dayError(e))
  const set = (day: number, patch: Partial<DayEntry>) =>
    setD((rows) =>
      rows.map((e) => {
        if (e.day !== day) return e
        const next = { ...e, ...patch } as Row
        // keep the first slot valid when opening/closing moves
        const opts = firstSlotOptions(next)
        if (!next.closed && opts.length && !opts.includes(next.firstSlot)) next.firstSlot = opts[0]!
        return next
      }),
    )

  async function submit(cancelConflicts = false) {
    setSaving(true)
    setError(null)
    try {
      const ok = await save(() =>
        settingsApi.schedule({ version: club.version, weeklySchedule: payload(d), cancelConflicts }),
      )
      if (ok) setConflicts(null)
    } catch (e) {
      if (e instanceof ApiError && e.code === 'SCHEDULE_CONFLICT')
        setConflicts(e.details.bookings as ConflictBooking[])
      else setError(errorText(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <SectionCard
      title="Hours & slots"
      description="Slots are 90 minutes, back to back from the first slot. Changes never move existing bookings."
      dirty={dirty && !invalid}
      saving={saving}
      error={error}
      onSave={() => void submit()}
    >
      <div className="flex flex-col divide-y divide-border">
        {d.map((e) => {
          const err = dayError(e)
          const nextDay = !e.closed && toMin(e.close) <= toMin(e.open)
          const name = DAYS[e.day]
          return (
            <div key={e.day} className="flex flex-col gap-2 py-3" role="group" aria-label={name}>
              <div className="flex flex-wrap items-end gap-3">
                <div className="w-12 self-center text-[15px] font-semibold">{name}</div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={e.closed}
                  aria-label={`${name} closed`}
                  onClick={() => set(e.day, { closed: !e.closed })}
                  className="flex items-center gap-2 self-center text-[13px] font-semibold"
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      'flex h-6 w-10 flex-none rounded-control p-[3px] transition-colors',
                      e.closed ? 'justify-end bg-court' : 'justify-start bg-border',
                    )}
                  >
                    <span className="size-[18px] rounded-full bg-white" />
                  </span>
                  Closed
                </button>
                {!e.closed && (
                  <>
                    <label className="flex flex-col gap-1 text-xs font-semibold text-muted">
                      Opens
                      <input
                        type="time"
                        aria-label={`${name} opens`}
                        value={e.open}
                        onChange={(ev) => set(e.day, { open: ev.target.value })}
                        className={cn(inputClass, 'w-[120px] !py-2')}
                      />
                    </label>
                    <label className="flex flex-col gap-1 text-xs font-semibold text-muted">
                      <span>Closes{nextDay && <span className="ml-1 text-court">· next day</span>}</span>
                      <input
                        type="time"
                        aria-label={`${name} closes`}
                        value={e.close}
                        onChange={(ev) => set(e.day, { close: ev.target.value })}
                        className={cn(inputClass, 'w-[120px] !py-2')}
                      />
                    </label>
                    <label className="flex flex-col gap-1 text-xs font-semibold text-muted">
                      First slot
                      <select
                        aria-label={`${name} first slot`}
                        value={e.firstSlot}
                        onChange={(ev) => set(e.day, { firstSlot: ev.target.value })}
                        className={cn(inputClass, 'w-[120px] !py-2')}
                      >
                        {firstSlotOptions(e).map((t) => (
                          <option key={t}>{t}</option>
                        ))}
                      </select>
                    </label>
                  </>
                )}
              </div>
              <p
                className={cn('m-0 font-mono text-xs font-semibold', err ? 'text-danger' : 'text-muted')}
                aria-live="polite"
              >
                {previewLine(e)}
              </p>
            </div>
          )
        })}
      </div>
      <ConflictBookingsSheet
        bookings={conflicts}
        title={`This affects ${conflicts?.length ?? 0} booking${conflicts?.length === 1 ? '' : 's'}.`}
        body="These bookings fall off the new grid. Cancel them (full refunds, players notified) or keep the current hours."
        confirmLabel="Cancel these and save"
        backLabel="Keep current hours"
        busy={saving}
        onConfirm={() => void submit(true)}
        onBack={() => {
          setConflicts(null)
          setD(draftOf(club.weeklySchedule))
        }}
      />
    </SectionCard>
  )
}
