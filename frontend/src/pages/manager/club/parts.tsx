import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useState, type FormEvent, type ReactNode } from 'react'
import { SettingsCtx, type Ctx } from './context'
import { ApiError } from '@/api/client'
import { qk } from '@/api/keys'
import { Button, Notice } from '@/components/ui'
import { Sheet } from '@/components/ui/Sheet'
import { useToast } from '@/components/ui/toast-context'
import type { ClubSettings, ConflictBooking } from '@/features/manager/settings'

/** Provides the club, the save helper and the version-conflict sheet (BR-92). */
export function SettingsProvider({ club, children }: { club: ClubSettings; children: ReactNode }) {
  const qc = useQueryClient()
  const toast = useToast()
  const [conflict, setConflict] = useState<ClubSettings | null>(null)
  const [generation, setGeneration] = useState(0)
  const [held, setHeld] = useState<ClubSettings | null>(null)
  const hold = useCallback<Ctx['hold']>((c) => setHeld((h) => (c ? (h ?? c) : null)), [])

  const save = useCallback<Ctx['save']>(
    async (fn, opts = {}) => {
      try {
        const out = await fn()
        if (out && typeof out === 'object' && 'weeklySchedule' in out) qc.setQueryData(qk.managerClub, out)
        else await qc.invalidateQueries({ queryKey: qk.managerClub })
        void qc.invalidateQueries({ queryKey: ['manager', 'today'] })
        void qc.invalidateQueries({ queryKey: qk.availabilityAll })
        setHeld(null)
        if (opts.toast !== false) toast(opts.toast ?? 'Saved.')
        return true
      } catch (e) {
        if (e instanceof ApiError && e.code === 'VERSION_CONFLICT') {
          setConflict((e.details.latest as ClubSettings | undefined) ?? null)
          if (!e.details.latest) void qc.invalidateQueries({ queryKey: qk.managerClub })
          return false
        }
        throw e
      }
    },
    [qc, toast],
  )

  return (
    <SettingsCtx.Provider value={{ club: held ?? club, generation, save, hold }}>
      {children}
      <Sheet
        open={conflict !== null}
        onOpenChange={() => undefined}
        title="Someone else changed these settings."
        description="Here's the latest version. Reapply your change."
      >
        <Button
          size="lg"
          onClick={() => {
            if (conflict) qc.setQueryData(qk.managerClub, conflict)
            else void qc.invalidateQueries({ queryKey: qk.managerClub })
            setConflict(null)
            setHeld(null)
            setGeneration((g) => g + 1)
          }}
        >
          Load latest
        </Button>
      </Sheet>
    </SettingsCtx.Provider>
  )
}

/** A settings section: card with title, body and a Save button that is disabled until something changed. */
export function SectionCard({
  title,
  description,
  dirty,
  saving,
  error,
  onSave,
  saveLabel = 'Save',
  children,
  footer,
}: {
  title: string
  description?: ReactNode
  dirty?: boolean
  saving?: boolean
  error?: string | null
  onSave?: () => void
  saveLabel?: string
  children: ReactNode
  footer?: ReactNode
}) {
  const body = (
    <>
      <div className="flex flex-col gap-1">
        <h2 className="t-section m-0">{title}</h2>
        {description && <p className="m-0 text-sm font-medium text-muted">{description}</p>}
      </div>
      {children}
      {error && (
        <Notice tone="danger" role="alert">
          {error}
        </Notice>
      )}
      {(onSave || footer) && (
        <div className="flex flex-wrap items-center gap-3">
          {onSave && (
            <Button type="submit" disabled={!dirty} loading={saving}>
              {saveLabel}
            </Button>
          )}
          {footer}
        </div>
      )}
    </>
  )
  const cls = 'flex flex-col gap-4 rounded-card border border-border bg-surface p-[18px]'
  if (!onSave) return <section className={cls}>{body}</section>
  return (
    <form
      noValidate
      aria-label={title}
      className={cls}
      onSubmit={(e: FormEvent) => {
        e.preventDefault()
        if (dirty && !saving) onSave()
      }}
    >
      {body}
    </form>
  )
}

/** "Cancel these and save" sheet for SCHEDULE_CONFLICT (BR-07, BR-08). */
export function ConflictBookingsSheet({
  bookings,
  title,
  body,
  confirmLabel,
  backLabel,
  busy,
  onConfirm,
  onBack,
}: {
  bookings: ConflictBooking[] | null
  title: string
  body: string
  confirmLabel: string
  backLabel: string
  busy?: boolean
  onConfirm: () => void
  onBack: () => void
}) {
  return (
    <Sheet
      open={bookings !== null}
      onOpenChange={(o) => !o && !busy && onBack()}
      title={title}
      description={body}
    >
      <ul className="m-0 flex max-h-[40vh] list-none flex-col gap-2 overflow-y-auto p-0">
        {bookings?.map((b) => (
          <li key={b.id} className="rounded-control bg-bg px-3 py-2.5 text-sm">
            <div className="font-semibold">
              Court {b.courtNumber} · {b.whenLabel}
            </div>
            <div className="text-xs font-medium text-muted">
              {b.code} · {b.players.join(', ')}
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex flex-col gap-2.5">
        <Button size="lg" variant="danger" loading={busy} onClick={onConfirm}>
          {confirmLabel}
        </Button>
        <Button size="lg" variant="ghost" disabled={busy} onClick={onBack}>
          {backLabel}
        </Button>
      </div>
    </Sheet>
  )
}
