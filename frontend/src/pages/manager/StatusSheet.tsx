import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import type { ApiError } from '@/api/client'
import { Button, Dot, Notice, Skeleton, TextArea } from '@/components/ui'
import { Sheet } from '@/components/ui/Sheet'
import { useToast } from '@/components/ui/toast-context'
import { managerActions, useManagerBooking, type StatusAction } from '@/features/manager/api'
import { cn } from '@/lib/cn'

const OPTIONS: Array<{ action: StatusAction; status: string; label: string; done: string }> = [
  { action: 'check_in', status: 'checked_in', label: 'Check in', done: 'checked in' },
  { action: 'complete', status: 'completed', label: 'Completed', done: 'marked completed' },
  { action: 'no_show', status: 'no_show', label: 'No-show', done: 'marked no-show' },
]

/** Manager status sheet (spec/07 sheets): players with phones, Check in / Completed / No-show, club cancel. */
export function StatusSheet({ bookingId, onClose }: { bookingId: string | null; onClose: () => void }) {
  const qc = useQueryClient()
  const toast = useToast()
  const q = useManagerBooking(bookingId)
  const b = q.data
  const [confirming, setConfirming] = useState(false)
  const [reason, setReason] = useState('')
  const refresh = () => void qc.invalidateQueries({ queryKey: ['manager'] })
  const who = b?.label.replace(/ \+\d+$/, '').replace(/^(Walk-in|Phone) · /, '') ?? ''

  const status = useMutation({
    mutationFn: (a: StatusAction) => managerActions.status(bookingId!, a),
    onSuccess: (r, a) => {
      qc.setQueryData(['manager', 'booking', r.id], r)
      refresh()
      toast(a === 'undo' ? `${who}: change undone` : `${who} ${OPTIONS.find((o) => o.action === a)!.done}`)
      if (a !== 'undo') close()
    },
  })
  const cancel = useMutation({
    mutationFn: () => managerActions.cancel(bookingId!, reason.trim()),
    onSuccess: () => {
      refresh()
      void qc.invalidateQueries({ queryKey: ['availability'] })
      toast('Booking cancelled. Players and waitlist notified.')
      close()
    },
  })
  function close() {
    setConfirming(false)
    setReason('')
    status.reset()
    cancel.reset()
    onClose()
  }
  const busy = status.isPending || cancel.isPending
  const err = (status.error ?? cancel.error) as ApiError | null

  return (
    <Sheet
      open={bookingId !== null}
      onOpenChange={(o) => !o && !busy && close()}
      eyebrow={
        b
          ? `${b.code} · ${b.source === 'app' ? 'App booking' : b.source === 'phone' ? 'Phone booking' : 'Walk-in'}`
          : undefined
      }
      title={b ? `Court ${b.courtNumber} · ${b.range}` : 'Booking'}
      description={b?.label}
    >
      {q.isPending && <Skeleton height={160} />}
      {q.isError && <Notice tone="danger">{(q.error as ApiError).message}</Notice>}
      {b && !confirming && (
        <div className="flex flex-col gap-4">
          <ul className="m-0 flex list-none flex-col gap-2 p-0" aria-label="Players">
            {b.players.map((p, i) => (
              <li key={i} className="flex items-center gap-3 rounded-control bg-bg px-3 py-2.5 text-sm">
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5 font-semibold">
                    {p.flagged && <Dot tone="danger" size={7} />}
                    {p.name}
                  </span>
                  <span className="block text-xs font-medium text-muted">
                    {p.role === 'booker'
                      ? 'Booker'
                      : p.role === 'walk_in'
                        ? 'Walk-in'
                        : p.pending
                          ? 'Invited'
                          : 'Player'}
                    {p.paid !== undefined && (p.paid ? ' · Paid' : ' · Owes')}
                  </span>
                </span>
                {p.phone ? (
                  <a href={`tel:${p.phone}`} className="font-mono text-[13px] font-semibold text-court">
                    {p.phone}
                  </a>
                ) : (
                  <span className="text-xs text-muted">No phone</span>
                )}
              </li>
            ))}
          </ul>

          <div role="group" aria-label="Status" className="flex gap-1 rounded-control bg-fill p-1">
            {OPTIONS.map((o) => {
              const on = b.status === o.status
              const allowed = b.actions.includes(o.action)
              return (
                <button
                  key={o.action}
                  type="button"
                  aria-pressed={on}
                  disabled={!allowed || busy}
                  onClick={() => status.mutate(o.action)}
                  className={cn(
                    'min-h-11 flex-1 rounded-[3px] px-2 text-sm whitespace-nowrap',
                    on ? 'bg-surface font-semibold shadow-segment' : 'font-medium text-muted',
                    !on && !allowed && 'opacity-50',
                  )}
                >
                  {o.label}
                </button>
              )
            })}
          </div>
          {b.actions.includes('undo') && (
            <Button
              size="sm"
              variant="link"
              className="self-start"
              disabled={busy}
              onClick={() => status.mutate('undo')}
            >
              Undo {b.status === 'checked_in' ? 'check-in' : `"${b.statusLabel}"`}
            </Button>
          )}
          {!b.actions.length && b.status === 'booked' && (
            <p className="m-0 text-xs font-medium text-muted">Check-in opens 30 minutes before the game.</p>
          )}
          {err && (
            <Notice tone="danger" role="alert">
              {err.message}
            </Notice>
          )}
          {b.canCancel && (
            <Button variant="danger-text" className="self-start !px-0" onClick={() => setConfirming(true)}>
              Cancel booking (court issue, never counted as late)
            </Button>
          )}
        </div>
      )}
      {b && confirming && (
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault()
            if (reason.trim().length >= 2) cancel.mutate()
          }}
        >
          <Notice tone="neutral">
            Every card payment is refunded in full. Players and the slot's waitlist are told.
          </Notice>
          <TextArea
            label="Reason (sent to the players)"
            value={reason}
            maxLength={200}
            rows={2}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Court lights broken"
            required
          />
          {cancel.error && (
            <Notice tone="danger" role="alert">
              {(cancel.error as ApiError).message}
            </Notice>
          )}
          <Button
            type="submit"
            size="lg"
            variant="danger"
            loading={cancel.isPending}
            disabled={reason.trim().length < 2}
          >
            Cancel booking
          </Button>
          <Button
            type="button"
            size="lg"
            variant="ghost"
            disabled={cancel.isPending}
            onClick={() => setConfirming(false)}
          >
            Back
          </Button>
        </form>
      )}
    </Sheet>
  )
}
