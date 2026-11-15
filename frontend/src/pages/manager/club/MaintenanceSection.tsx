import { useState } from 'react'
import { ApiError } from '@/api/client'
import { Button, Field, Notice } from '@/components/ui'
import { Sheet } from '@/components/ui/Sheet'
import { inputClass } from '@/components/ui/styles'
import { settingsApi, type ConflictBooking } from '@/features/manager/settings'
import { bahrainYmd, dayLabel, hhmm } from '@/lib/time'
import { ConflictBookingsSheet, SectionCard } from './parts'
import { errorText, useHoldWhileDirty, useSettings } from './context'

/** "2026-11-12T16:00" typed in Bahrain time -> UTC ISO */
function bahrainLocalToIso(v: string): string {
  return new Date(Date.parse(`${v}:00+03:00`)).toISOString()
}

function when(iso: string): string {
  return `${dayLabel(bahrainYmd(iso))} ${hhmm(iso)}`
}

function BlockSheet({ onClose }: { onClose: () => void }) {
  const { club, save } = useSettings()
  const [courtId, setCourtId] = useState<string>('all')
  const today = bahrainYmd()
  const [from, setFrom] = useState(`${today}T08:00`)
  const [to, setTo] = useState(`${today}T12:00`)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState<{ courts: string[]; bookings: ConflictBooking[] } | null>(null)
  useHoldWhileDirty(
    courtId !== 'all' || from !== `${today}T08:00` || to !== `${today}T12:00` || reason !== '',
  )

  async function submit(courts: string[], cancelAffected: boolean) {
    if (!reason.trim()) return setError('Give a reason players will see.')
    if (to <= from) return setError('The block must end after it starts.')
    setBusy(true)
    setError(null)
    const failed: string[] = []
    const bookings: ConflictBooking[] = []
    let blocked = 0
    let cancelled = 0
    try {
      for (const id of courts) {
        try {
          const r = await settingsApi.addBlock(id, {
            from: bahrainLocalToIso(from),
            to: bahrainLocalToIso(to),
            reason: reason.trim(),
            cancelAffected,
          })
          blocked += 1
          cancelled += r.cancelled
        } catch (e) {
          if (e instanceof ApiError && e.code === 'SCHEDULE_CONFLICT') {
            failed.push(id)
            bookings.push(...(e.details.bookings as ConflictBooking[]))
          } else throw e
        }
      }
      if (blocked) {
        await save(async () => null, {
          toast: cancelled
            ? `Blocked. ${cancelled} booking${cancelled === 1 ? '' : 's'} cancelled and refunded.`
            : 'Blocked.',
        })
      }
      if (failed.length) setPending({ courts: failed, bookings })
      else onClose()
    } catch (e) {
      setError(errorText(e))
    } finally {
      setBusy(false)
    }
  }

  const all = club.courts.filter((c) => c.isActive).map((c) => c.id)
  return (
    <>
      <Sheet
        open={pending === null}
        onOpenChange={(o) => !o && !busy && onClose()}
        title="Block courts for maintenance"
      >
        <form
          noValidate
          className="flex flex-col gap-3.5"
          onSubmit={(e) => {
            e.preventDefault()
            void submit(courtId === 'all' ? all : [courtId], false)
          }}
        >
          <label className="flex flex-col gap-1.5 text-[13px] font-semibold" htmlFor="block-court">
            Court
            <select
              id="block-court"
              value={courtId}
              onChange={(e) => setCourtId(e.target.value)}
              className={inputClass}
            >
              <option value="all">All courts</option>
              {club.courts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <div className="flex flex-wrap gap-3">
            <Field
              label="From (Bahrain time)"
              type="datetime-local"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
            <Field
              label="To (Bahrain time)"
              type="datetime-local"
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </div>
          <Field
            label="Reason"
            value={reason}
            maxLength={200}
            placeholder="Resurfacing, lights repair…"
            onChange={(e) => setReason(e.target.value)}
          />
          {error && (
            <Notice tone="danger" role="alert">
              {error}
            </Notice>
          )}
          <Button type="submit" size="lg" loading={busy}>
            Block
          </Button>
        </form>
      </Sheet>
      <ConflictBookingsSheet
        bookings={pending?.bookings ?? null}
        title={`This affects ${pending?.bookings.length ?? 0} booking${pending?.bookings.length === 1 ? '' : 's'}.`}
        body="Players will be refunded in full and notified."
        confirmLabel="Block and cancel bookings"
        backLabel="Back"
        busy={busy}
        onConfirm={() => {
          const courts = pending?.courts ?? []
          setPending(null)
          void submit(courts, true)
        }}
        onBack={() => setPending(null)}
      />
    </>
  )
}

/** Maintenance blocks (BR-08): court or all, from–to, reason. */
export function MaintenanceSection() {
  const { club, save } = useSettings()
  const [adding, setAdding] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const blocks = club.courts
    .flatMap((c) => c.blocks.map((b) => ({ ...b, court: c })))
    .sort((a, b) => a.from.localeCompare(b.from))
  return (
    <SectionCard
      title="Maintenance"
      description="Blocked courts can't be booked. Removing a block alerts the waitlist."
      error={error}
    >
      {blocks.length === 0 ? (
        <p className="m-0 text-sm font-medium text-muted">No maintenance planned.</p>
      ) : (
        <ul className="m-0 flex list-none flex-col divide-y divide-border p-0">
          {blocks.map((b) => (
            <li key={b.id} className="flex flex-wrap items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <div className="text-[15px] font-semibold">
                  {b.court.name} · {b.reason}
                </div>
                <div className="text-xs font-medium text-muted">
                  {when(b.from)} – {when(b.to)}
                </div>
              </div>
              <Button
                size="sm"
                variant="danger-text"
                aria-label={`Remove block on ${b.court.name}`}
                onClick={async () => {
                  setError(null)
                  try {
                    await save(() => settingsApi.removeBlock(b.court.id, b.id).then(() => null), {
                      toast: 'Block removed.',
                    })
                  } catch (e) {
                    setError(errorText(e))
                  }
                }}
              >
                Remove
              </Button>
            </li>
          ))}
        </ul>
      )}
      <Button variant="secondary" className="self-start" onClick={() => setAdding(true)}>
        Add block
      </Button>
      {adding && <BlockSheet onClose={() => setAdding(false)} />}
    </SectionCard>
  )
}
