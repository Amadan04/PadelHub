import { useState } from 'react'
import { ApiError } from '@/api/client'
import { Button, Field, Notice, SwitchRow } from '@/components/ui'
import { Sheet } from '@/components/ui/Sheet'
import { inputClass } from '@/components/ui/styles'
import { settingsApi, type Band, type ConflictBooking, type Special } from '@/features/manager/settings'
import { cn } from '@/lib/cn'
import { bahrainYmd, dayLabel } from '@/lib/time'
import { bandsError, normalizeBands } from '@/features/manager/bands'
import { BandsEditor } from './BandsEditor'
import { ConflictBookingsSheet, SectionCard } from './parts'
import { errorText, useHoldWhileDirty, useSettings } from './context'

interface Draft {
  label: string
  fromDate: string
  toDate: string
  closed: boolean
  open: string
  close: string
  firstSlot: string
  ownPrices: boolean
  bands: Band[]
}

function draftOf(s: Special | null, clubBands: Band[]): Draft {
  const today = bahrainYmd()
  return {
    label: s?.label ?? '',
    fromDate: s?.fromDate ?? today,
    toDate: s?.toDate ?? today,
    closed: s?.closed ?? false,
    open: s?.open ?? '16:00',
    close: s?.close ?? '01:00',
    firstSlot: s?.firstSlot ?? s?.open ?? '16:00',
    ownPrices: !!s?.priceBands,
    bands: s?.priceBands ?? clubBands.map((b) => ({ ...b, days: [...b.days] })),
  }
}

export function TimeField({
  label,
  value,
  onChange,
  id,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  id: string
}) {
  return (
    <label className="flex flex-col gap-1.5 text-[13px] font-semibold" htmlFor={id}>
      {label}
      <input
        id={id}
        type="time"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(inputClass, 'w-[130px]')}
      />
    </label>
  )
}

function SpecialSheet({ special, onClose }: { special: Special | null; onClose: () => void }) {
  const { club, save } = useSettings()
  const [d, setD] = useState<Draft>(() => draftOf(special, club.priceBands))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [conflicts, setConflicts] = useState<ConflictBooking[] | null>(null)
  const set = (p: Partial<Draft>) => setD((x) => ({ ...x, ...p }))
  useHoldWhileDirty(JSON.stringify(d) !== JSON.stringify(draftOf(special, club.priceBands)))
  const problems = !d.label.trim()
    ? 'Give it a name, like Ramadan.'
    : d.toDate < d.fromDate
      ? 'The end date must be on or after the start date.'
      : d.ownPrices
        ? bandsError(d.bands)
        : null

  async function submit(cancelConflicts = false) {
    if (problems) {
      setError(problems)
      return
    }
    const body: Record<string, unknown> = {
      version: club.version,
      label: d.label.trim(),
      fromDate: d.fromDate,
      toDate: d.toDate,
      closed: d.closed,
      cancelConflicts,
      ...(d.closed ? {} : { open: d.open, close: d.close, firstSlot: d.firstSlot || d.open }),
      priceBands: d.ownPrices && !d.closed ? normalizeBands(d.bands) : null,
    }
    setBusy(true)
    setError(null)
    try {
      const ok = await save(() =>
        special ? settingsApi.editSpecial(special.id, body) : settingsApi.addSpecial(body),
      )
      if (ok) onClose()
    } catch (e) {
      if (e instanceof ApiError && e.code === 'SCHEDULE_CONFLICT')
        setConflicts(e.details.bookings as ConflictBooking[])
      else setError(errorText(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Sheet
        open={conflicts === null}
        onOpenChange={(o) => !o && !busy && onClose()}
        title={special ? `Edit ${special.label}` : 'Add special day'}
      >
        <form
          noValidate
          className="flex flex-col gap-3.5"
          onSubmit={(e) => {
            e.preventDefault()
            void submit()
          }}
        >
          <Field
            label="Name"
            value={d.label}
            maxLength={60}
            placeholder="Ramadan, Eid, National Day…"
            onChange={(e) => set({ label: e.target.value })}
          />
          <div className="flex flex-wrap gap-3">
            <Field
              label="From"
              type="date"
              value={d.fromDate}
              onChange={(e) => set({ fromDate: e.target.value })}
            />
            <Field
              label="To"
              type="date"
              value={d.toDate}
              onChange={(e) => set({ toDate: e.target.value })}
            />
          </div>
          <SwitchRow label="Closed all day" checked={d.closed} onChange={(closed) => set({ closed })} />
          {!d.closed && (
            <>
              <div className="flex flex-wrap gap-3">
                <TimeField id="sp-open" label="Opens" value={d.open} onChange={(open) => set({ open })} />
                <TimeField
                  id="sp-close"
                  label="Closes"
                  value={d.close}
                  onChange={(close) => set({ close })}
                />
                <TimeField
                  id="sp-first"
                  label="First slot"
                  value={d.firstSlot}
                  onChange={(firstSlot) => set({ firstSlot })}
                />
              </div>
              <SwitchRow
                label="Special prices"
                description="Off: the usual club prices apply."
                checked={d.ownPrices}
                onChange={(ownPrices) => set({ ownPrices })}
              />
              {d.ownPrices && (
                <BandsEditor idPrefix="special" bands={d.bands} onChange={(bands) => set({ bands })} />
              )}
            </>
          )}
          {error && (
            <Notice tone="danger" role="alert">
              {error}
            </Notice>
          )}
          <Button type="submit" size="lg" loading={busy}>
            Save special day
          </Button>
        </form>
      </Sheet>
      <ConflictBookingsSheet
        bookings={conflicts}
        title={`This affects ${conflicts?.length ?? 0} booking${conflicts?.length === 1 ? '' : 's'}.`}
        body="These bookings fall outside the new hours. Players will be refunded in full and notified."
        confirmLabel="Cancel these and save"
        backLabel="Keep current hours"
        busy={busy}
        onConfirm={() => void submit(true)}
        onBack={() => setConflicts(null)}
      />
    </>
  )
}

function describe(s: Special): string {
  const dates =
    s.fromDate === s.toDate ? dayLabel(s.fromDate) : `${dayLabel(s.fromDate)} – ${dayLabel(s.toDate)}`
  if (s.closed) return `${dates} · Closed`
  return `${dates} · ${s.open}–${s.close} · first slot ${s.firstSlot ?? s.open}${s.priceBands ? ' · special prices' : ''}`
}

/** Special days (BR-04): Ramadan, Eid, National Day… closed or custom hours, optional prices. */
export function SpecialSection() {
  const { club, save, generation } = useSettings()
  const [editing, setEditing] = useState<Special | 'new' | null>(null)
  const [error, setError] = useState<string | null>(null)
  return (
    <SectionCard
      title="Special days"
      description="Override the weekly hours for holidays and seasons."
      error={error}
    >
      {club.specialSchedules.length === 0 ? (
        <p className="m-0 text-sm font-medium text-muted">No special days yet.</p>
      ) : (
        <ul className="m-0 flex list-none flex-col divide-y divide-border p-0">
          {club.specialSchedules.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <div className="text-[15px] font-semibold">{s.label}</div>
                <div className="text-xs font-medium text-muted">{describe(s)}</div>
              </div>
              <Button size="sm" variant="ghost" onClick={() => setEditing(s)} aria-label={`Edit ${s.label}`}>
                Edit
              </Button>
              <Button
                size="sm"
                variant="danger-text"
                aria-label={`Delete ${s.label}`}
                onClick={async () => {
                  setError(null)
                  try {
                    await save(() => settingsApi.deleteSpecial(s.id, club.version), {
                      toast: `${s.label} removed.`,
                    })
                  } catch (e) {
                    setError(errorText(e))
                  }
                }}
              >
                Delete
              </Button>
            </li>
          ))}
        </ul>
      )}
      <Button variant="secondary" className="self-start" onClick={() => setEditing('new')}>
        Add special day
      </Button>
      {editing && (
        <SpecialSheet
          key={`${editing === 'new' ? 'new' : editing.id}-${generation}`}
          special={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </SectionCard>
  )
}
