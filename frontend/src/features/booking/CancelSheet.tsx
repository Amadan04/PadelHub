import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { ApiError } from '@/api/client'
import { qk } from '@/api/keys'
import { Button, Notice } from '@/components/ui'
import { Sheet } from '@/components/ui/Sheet'
import { useToast } from '@/components/ui/toast-context'
import { dayLabel, hhmm } from '@/lib/time'
import { bookingActions } from './api'
import type { Booking } from './types'

/**
 * Cancel sheet (spec/07 sheets, BR-50..53). `isLate` comes from the API: the late warning (danger) says card
 * payments won't be refunded; on time (lime) says they are refunded in full.
 */
export function CancelSheet({ booking, onClose }: { booking: Booking | null; onClose: () => void }) {
  const qc = useQueryClient()
  const toast = useToast()
  const cancel = useMutation({
    mutationFn: (b: Booking) => bookingActions.cancel(b.id),
    onSuccess: (r) => {
      toast(
        r.late
          ? `Cancelled (late). Slot released, ${r.waitlistNotified} waitlisted player${r.waitlistNotified === 1 ? '' : 's'} notified.`
          : 'Cancelled. Slot released, waitlist notified.',
      )
      qc.setQueryData(qk.booking(r.id), r)
      void qc.invalidateQueries({ queryKey: qk.bookingsAll })
      void qc.invalidateQueries({ queryKey: qk.availabilityAll })
      onClose()
    },
  })
  const b = booking
  const hours = b?.cancellationDeadlineHours ?? 6
  const err = cancel.error as ApiError | null

  return (
    <Sheet
      open={b !== null}
      onOpenChange={(o) => {
        if (!o && !cancel.isPending) {
          cancel.reset()
          onClose()
        }
      }}
      title={
        b
          ? `Cancel ${b.club.name}, ${dayLabel(b.businessDate).replace(/^Today/, 'today')} ${hhmm(b.slotStart)}?`
          : ''
      }
    >
      {b && (
        <div className="flex flex-col gap-3">
          {b.isLate ? (
            <Notice tone="danger">
              It's less than {hours} hours to start. You can still cancel, but it'll be recorded as a late
              cancellation at this club and card payments won't be refunded.
            </Notice>
          ) : (
            <Notice tone="court">
              Free cancellation until {hours} hours before. You're well within it. Card payments are refunded
              in full.
            </Notice>
          )}
          <p className="m-0 text-sm font-medium text-muted">
            Everyone on the booking and the slot's waitlist will be told.
          </p>
          {err && (
            <Notice tone="danger" role="alert">
              {err.message}
            </Notice>
          )}
          <Button size="lg" variant="danger" loading={cancel.isPending} onClick={() => cancel.mutate(b)}>
            Yes, cancel it
          </Button>
          <Button size="lg" variant="ghost" disabled={cancel.isPending} onClick={onClose}>
            Keep my booking
          </Button>
        </div>
      )}
    </Sheet>
  )
}
