import { useState } from 'react'
import { ApiError } from '@/api/client'
import { Button, Field, Notice, Segmented, SwitchRow } from '@/components/ui'
import { Sheet } from '@/components/ui/Sheet'
import { settingsApi, type Band, type ConflictBooking, type CourtSettings } from '@/features/manager/settings'
import { bandsError, normalizeBands } from '@/features/manager/bands'
import { BandsEditor } from './BandsEditor'
import { ConflictBookingsSheet, SectionCard } from './parts'
import { errorText, useHoldWhileDirty, useSettings } from './context'

type Kind = 'indoor' | 'outdoor'

interface Draft {
  name: string
  type: Kind
  surface: string
  isActive: boolean
  ownPrices: boolean
  bands: Band[]
}

function draftOf(c: CourtSettings | null, clubBands: Band[]): Draft {
  return {
    name: c?.name ?? '',
    type: c?.type ?? 'indoor',
    surface: c?.surface ?? 'Panoramic glass',
    isActive: c?.isActive ?? true,
    ownPrices: !!c?.priceBands,
    bands: c?.priceBands ?? clubBands.map((b) => ({ ...b, days: [...b.days] })),
  }
}

function CourtSheet({
  court,
  adding,
  onClose,
}: {
  court: CourtSettings | null
  adding: boolean
  onClose: () => void
}) {
  const { club, save } = useSettings()
  const open = adding || court !== null
  const [d, setD] = useState<Draft>(() => draftOf(court, club.priceBands))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [conflicts, setConflicts] = useState<ConflictBooking[] | null>(null)
  const set = (patch: Partial<Draft>) => setD((x) => ({ ...x, ...patch }))
  useHoldWhileDirty(JSON.stringify(d) !== JSON.stringify(draftOf(court, club.priceBands)))
  const nameErr = !d.name.trim() ? 'Enter a court name.' : undefined
  const bandErr = d.ownPrices ? bandsError(d.bands) : null

  async function submit(cancelConflicts = false) {
    if (nameErr || !d.surface.trim() || bandErr) return
    setBusy(true)
    setError(null)
    try {
      const ok = await save(
        () => {
          if (!court)
            return settingsApi.addCourt({ name: d.name.trim(), type: d.type, surface: d.surface.trim() })
          const body: Record<string, unknown> = { version: court.version, cancelConflicts }
          if (d.name.trim() !== court.name) body.name = d.name.trim()
          if (d.type !== court.type) body.type = d.type
          if (d.surface.trim() !== court.surface) body.surface = d.surface.trim()
          if (d.isActive !== court.isActive) body.isActive = d.isActive
          if (d.ownPrices) body.priceBands = normalizeBands(d.bands)
          else if (court.priceBands) body.clearPriceBands = true
          return settingsApi.patchCourt(court.id, body)
        },
        { toast: court ? 'Saved.' : `${d.name.trim()} added.` },
      )
      if (ok) {
        setConflicts(null)
        onClose()
      }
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
        open={open && conflicts === null}
        onOpenChange={(o) => !o && !busy && onClose()}
        title={court ? `Edit ${court.name}` : 'Add court'}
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
            label="Court name"
            value={d.name}
            maxLength={40}
            onChange={(e) => set({ name: e.target.value })}
            error={d.name ? undefined : nameErr}
            placeholder="Court 5"
          />
          <Segmented<Kind>
            label="Court type"
            value={d.type}
            onChange={(type) => set({ type })}
            options={[
              { value: 'indoor', label: 'Indoor' },
              { value: 'outdoor', label: 'Outdoor' },
            ]}
          />
          <Field
            label="Surface"
            value={d.surface}
            maxLength={60}
            onChange={(e) => set({ surface: e.target.value })}
          />
          {court && (
            <>
              <SwitchRow
                label="Active"
                description="Inactive courts don't show to players."
                checked={d.isActive}
                onChange={(isActive) => set({ isActive })}
              />
              <SwitchRow
                label="Use club prices"
                description="Turn off to give this court its own price bands."
                checked={!d.ownPrices}
                onChange={(v) => set({ ownPrices: !v })}
              />
              {d.ownPrices && (
                <BandsEditor
                  idPrefix={`court-${court.id}`}
                  bands={d.bands}
                  onChange={(bands) => set({ bands })}
                />
              )}
              {bandErr && <p className="m-0 text-xs font-semibold text-danger">{bandErr}</p>}
            </>
          )}
          {error && (
            <Notice tone="danger" role="alert">
              {error}
            </Notice>
          )}
          <Button type="submit" size="lg" loading={busy}>
            {court ? 'Save court' : 'Add court'}
          </Button>
        </form>
      </Sheet>
      <ConflictBookingsSheet
        bookings={conflicts}
        title={`This affects ${conflicts?.length ?? 0} booking${conflicts?.length === 1 ? '' : 's'}.`}
        body="Players will be refunded in full and notified."
        confirmLabel="Cancel these and save"
        backLabel="Back"
        busy={busy}
        onConfirm={() => void submit(true)}
        onBack={() => setConflicts(null)}
      />
    </>
  )
}

/** Courts: list with edit sheet, Add court. */
export function CourtsSection() {
  const { club, generation } = useSettings()
  const [editing, setEditing] = useState<CourtSettings | null>(null)
  const [adding, setAdding] = useState(false)
  return (
    <SectionCard
      title="Courts"
      description="Players see active courts. Each court can use the club prices or its own."
    >
      <ul className="m-0 flex list-none flex-col divide-y divide-border p-0">
        {club.courts.map((c) => (
          <li key={c.id} className="flex items-center gap-3 py-3">
            <div className="min-w-0 flex-1">
              <div className="text-[15px] font-semibold">{c.name}</div>
              <div className="text-xs font-medium text-muted">
                {c.type === 'indoor' ? 'Indoor' : 'Outdoor'} · {c.surface} ·{' '}
                {c.isActive ? 'Active' : 'Inactive'}
                {c.priceBands ? ' · Own prices' : ''}
              </div>
            </div>
            <Button size="sm" variant="ghost" onClick={() => setEditing(c)} aria-label={`Edit ${c.name}`}>
              Edit
            </Button>
          </li>
        ))}
      </ul>
      <Button variant="secondary" className="self-start" onClick={() => setAdding(true)}>
        Add court
      </Button>
      {(editing || adding) && (
        <CourtSheet
          key={`${editing?.id ?? 'new'}-${editing?.version ?? 0}-${generation}`}
          court={editing}
          adding={adding}
          onClose={() => {
            setEditing(null)
            setAdding(false)
          }}
        />
      )}
    </SectionCard>
  )
}
