import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useLocation, useNavigate } from 'react-router-dom'
import { api, type ApiError } from '@/api/client'
import { qk } from '@/api/keys'
import { useAuth } from '@/auth/context'
import { Button, Notice } from '@/components/ui'
import { Sheet } from '@/components/ui/Sheet'
import { useToast } from '@/components/ui/toast-context'
import { hhmm } from '@/lib/time'

export interface WaitlistTarget {
  clubId: string
  clubName?: string
  slotStart: string
  /** null = any court at this club */
  courtId: string | null
  courtNumber?: number
  /** players already waiting, when known */
  waiting?: number
}

/**
 * Waitlist sheet (court taken / full slot, BR-60..63). Guests are sent to log in and come back here.
 * On success: toast and the availability/waitlist caches refresh.
 */
export function WaitlistSheet({ target, onClose }: { target: WaitlistTarget | null; onClose: () => void }) {
  const { user } = useAuth()
  const toast = useToast()
  const qc = useQueryClient()
  const navigate = useNavigate()
  const location = useLocation()
  const join = useMutation({
    mutationFn: (t: WaitlistTarget) =>
      api<{ waitingCount: number }>('/waitlist', {
        method: 'POST',
        body: { clubId: t.clubId, courtId: t.courtId, slotStart: t.slotStart },
      }),
    onSuccess: () => {
      toast("You're on the waitlist. We'll ping you the moment it frees up.")
      void qc.invalidateQueries({ queryKey: qk.waitlist })
      void qc.invalidateQueries({ queryKey: qk.availabilityAll })
      onClose()
    },
  })
  const time = target ? hhmm(target.slotStart) : ''
  const title = target?.courtNumber
    ? `Court ${target.courtNumber} is taken at ${time}`
    : `Every court is full at ${time}`
  const err = join.error as ApiError | null
  const already = err?.code === 'ALREADY_ON_WAITLIST'

  const onJoin = () => {
    if (!target) return
    if (!user) {
      navigate(`/login?next=${encodeURIComponent(location.pathname + location.search)}`, {
        state: { t: 'zoom' },
      })
      return
    }
    join.mutate(target)
  }

  return (
    <Sheet
      open={target !== null}
      onOpenChange={(o) => {
        if (!o) {
          join.reset()
          onClose()
        }
      }}
      eyebrow="Court taken"
      title={title}
      description={
        <>
          Join the waitlist and we'll alert you the second it's cancelled.
          {target?.waiting !== undefined &&
            ` ${target.waiting} player${target.waiting === 1 ? ' is' : 's are'} waiting.`}{' '}
          First to book gets it.
        </>
      }
    >
      {err && (
        <Notice tone={already ? 'court' : 'danger'} role="alert">
          {err.message}
        </Notice>
      )}
      {user && user.role !== 'player' ? (
        <Notice tone="neutral">Waitlists are for player accounts.</Notice>
      ) : (
        <Button size="lg" loading={join.isPending} disabled={already} onClick={onJoin}>
          {user ? 'Join waitlist' : 'Log in to join the waitlist'}
        </Button>
      )}
      <Button size="lg" variant="ghost" onClick={onClose}>
        Pick another court
      </Button>
    </Sheet>
  )
}
