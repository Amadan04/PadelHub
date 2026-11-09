import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { idempotencyKey, NETWORK_ERROR, type ApiError } from '@/api/client'
import { qk } from '@/api/keys'
import { usePageTitle } from '@/app/usePageTitle'
import { Button, EmptyState, Notice, Segmented, Skeleton } from '@/components/ui'
import { StaggerItem } from '@/components/ui/Stagger'
import { Sheet } from '@/components/ui/Sheet'
import { useToast } from '@/components/ui/toast-context'
import { bookingActions, downloadIcs, useBookings, useMyWaitlist, type Invitee } from '@/features/booking/api'
import { CancelSheet } from '@/features/booking/CancelSheet'
import { InvitePicker } from '@/features/booking/InvitePicker'
import { PaymentSheet } from '@/features/booking/PaymentSheet'
import type { Booking, BookingPlayer } from '@/features/booking/types'
import { WhatsAppSheet } from '@/features/booking/WhatsAppSheet'
import { formatBhd } from '@/lib/money'
import { BookingCard, PastCard, type CardAction } from './BookingCard'

type Tab = 'upcoming' | 'past'

function useRefreshBookings() {
  const qc = useQueryClient()
  return (b?: Booking) => {
    if (b) qc.setQueryData(qk.booking(b.id), b)
    void qc.invalidateQueries({ queryKey: qk.bookingsAll })
  }
}

function CashSheet({
  target,
  onClose,
}: {
  target: { b: Booking; p: BookingPlayer } | null
  onClose: () => void
}) {
  const refresh = useRefreshBookings()
  const toast = useToast()
  const undo = target?.p.paidMethod === 'cash'
  const m = useMutation({
    mutationFn: (t: { b: Booking; p: BookingPlayer }) => bookingActions.cash(t.b.id, t.p.index, !undo),
    onSuccess: (b) => {
      refresh(b)
      toast(undo ? 'Cash mark removed.' : `${target?.p.name.split(' ')[0]} marked paid at the club.`)
      onClose()
    },
  })
  return (
    <Sheet
      open={target !== null}
      onOpenChange={(o) => !o && !m.isPending && (m.reset(), onClose())}
      title={
        target
          ? undo
            ? `Undo ${target.p.name}'s cash payment?`
            : `Mark ${target.p.name} paid at the club?`
          : ''
      }
      description={
        target && !undo
          ? `${formatBhd(target.p.owesFils)} collected at the desk. You can undo this.`
          : undefined
      }
    >
      <div className="flex flex-col gap-2.5">
        {m.error && (
          <Notice tone="danger" role="alert">
            {(m.error as ApiError).message}
          </Notice>
        )}
        <Button size="lg" loading={m.isPending} onClick={() => target && m.mutate(target)}>
          {undo ? 'Undo' : 'Mark paid'}
        </Button>
        <Button size="lg" variant="ghost" onClick={onClose} disabled={m.isPending}>
          Not now
        </Button>
      </div>
    </Sheet>
  )
}

function LeaveSheet({ booking, onClose }: { booking: Booking | null; onClose: () => void }) {
  const refresh = useRefreshBookings()
  const toast = useToast()
  const m = useMutation({
    mutationFn: (b: Booking) => bookingActions.leave(b.id),
    onSuccess: () => {
      refresh()
      toast('You left the game. The booker has been told.')
      onClose()
    },
  })
  return (
    <Sheet
      open={booking !== null}
      onOpenChange={(o) => !o && !m.isPending && (m.reset(), onClose())}
      title="Leave this game?"
      description="Your share goes back to the others. The booker gets a notification."
    >
      <div className="flex flex-col gap-2.5">
        {m.error && (
          <Notice tone="danger" role="alert">
            {(m.error as ApiError).message}
          </Notice>
        )}
        <Button size="lg" variant="danger" loading={m.isPending} onClick={() => booking && m.mutate(booking)}>
          Leave game
        </Button>
        <Button size="lg" variant="ghost" onClick={onClose} disabled={m.isPending}>
          Stay in
        </Button>
      </div>
    </Sheet>
  )
}

function InviteSheet({ booking, onClose }: { booking: Booking | null; onClose: () => void }) {
  const refresh = useRefreshBookings()
  const toast = useToast()
  const [picked, setPicked] = useState<Invitee[]>([])
  const active =
    booking?.players.filter((p) => p.inviteStatus === 'accepted' || p.inviteStatus === 'pending') ?? []
  const room = 4 - active.length
  const m = useMutation({
    mutationFn: async (b: Booking) => {
      let last = b
      for (const i of picked)
        last = await bookingActions.invite(b.id, i.userId ? { userId: i.userId } : { email: i.email! })
      return last
    },
    onSuccess: (b) => {
      refresh(b)
      toast(picked.length === 1 ? 'Invite sent.' : `${picked.length} invites sent.`)
      setPicked([])
      onClose()
    },
  })
  return (
    <Sheet
      open={booking !== null}
      onOpenChange={(o) => !o && !m.isPending && (m.reset(), setPicked([]), onClose())}
      title="Invite someone"
      description={`Room for ${room} more. Shares are recalculated for everyone who hasn't paid yet.`}
    >
      <div className="flex flex-col gap-3">
        <InvitePicker value={picked} onChange={(v) => setPicked(v.slice(0, room))} />
        {m.error && (
          <Notice tone="danger" role="alert">
            {(m.error as ApiError).message}
          </Notice>
        )}
        <Button
          size="lg"
          disabled={!picked.length}
          loading={m.isPending}
          onClick={() => booking && m.mutate(booking)}
        >
          {picked.length > 1 ? `Send ${picked.length} invites` : 'Send invite'}
        </Button>
      </div>
    </Sheet>
  )
}

function Waitlists() {
  const q = useMyWaitlist()
  const qc = useQueryClient()
  const toast = useToast()
  const leave = useMutation({
    mutationFn: (id: string) => bookingActions.leaveWaitlist(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: qk.waitlist })
      toast('You left the waitlist.')
    },
  })
  const items = q.data ?? []
  if (!items.length) return null
  return (
    <section aria-labelledby="wl-h" className="flex flex-col gap-2">
      <h2 id="wl-h" className="eyebrow m-0 text-muted">
        You're on the waitlist
      </h2>
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {items.map((w) => (
          <li
            key={w.id}
            className="flex items-center gap-3 rounded-card border border-border bg-surface px-4 py-3"
          >
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold">
                {w.timeLabel} · <Link to={`/clubs/${w.clubSlug}?date=${w.businessDate}`}>{w.clubName}</Link>
              </div>
              <div className="text-xs font-medium text-muted">
                {w.whenLabel.split(',')[0]} · {w.courtNumber ? `Court ${w.courtNumber}` : 'Any court'}
              </div>
            </div>
            <Button
              size="sm"
              variant="ghost"
              loading={leave.isPending && leave.variables === w.id}
              onClick={() => leave.mutate(w.id)}
            >
              Leave
            </Button>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** 1h My bookings: upcoming (players & shares, cash marks, pay, invite, leave, cancel), waitlists, past. */
export default function BookingsPage() {
  const [params, setParams] = useSearchParams()
  const tab: Tab = params.get('tab') === 'past' ? 'past' : 'upcoming'
  const navigate = useNavigate()
  const toast = useToast()
  const refresh = useRefreshBookings()
  const q = useBookings(tab)
  usePageTitle('My bookings')

  const [cancel, setCancel] = useState<Booking | null>(null)
  const [share, setShare] = useState<string | null>(null)
  const [cash, setCash] = useState<{ b: Booking; p: BookingPlayer } | null>(null)
  const [leave, setLeave] = useState<Booking | null>(null)
  const [invite, setInvite] = useState<Booking | null>(null)
  const [pay, setPay] = useState<{ b: Booking; who: number | 'all'; amount: number } | null>(null)
  const payKey = useRef<string | null>(null)

  const onAction = (a: CardAction) => {
    const b = a.booking
    switch (a.kind) {
      case 'share':
        return setShare(b.id)
      case 'calendar':
        return void downloadIcs(b).then(
          (name) => toast(`${name} downloaded`),
          (e: ApiError) => toast(e.message),
        )
      case 'cancel':
        return setCancel(b)
      case 'cash':
        return setCash({ b, p: a.player })
      case 'leave':
        return setLeave(b)
      case 'invite':
        return setInvite(b)
      case 'payAll':
        return setPay({ b, who: 'all', amount: b.owedTotalFils })
      case 'payMine':
        return setPay({ b, who: b.myIndex ?? 0, amount: b.myOwesFils })
    }
  }

  const items = q.data?.pages.flatMap((p) => p.items) ?? []
  // /b/{code} sends players here with ?open={id}: bring that booking into view
  const openId = params.get('open')
  useEffect(() => {
    if (!openId || !items.length) return
    const el = document.getElementById(`booking-${openId}`)
    el?.scrollIntoView?.({ block: 'start' })
    el?.focus()
  }, [openId, items.length])

  return (
    <div className="page flex flex-col gap-4 !pt-4" style={{ maxWidth: 960 }}>
      <h1 className="t-h1 m-0">My bookings</h1>
      <Segmented<Tab>
        label="Bookings"
        value={tab}
        onChange={(v) => setParams(v === 'past' ? { tab: 'past' } : {}, { replace: true })}
        options={[
          { value: 'upcoming', label: 'Upcoming' },
          { value: 'past', label: 'Past' },
        ]}
        className="self-start"
      />

      {q.isPending && (
        <div className="flex flex-col gap-3">
          <Skeleton height={200} />
          <Skeleton height={200} />
        </div>
      )}
      {q.isError && (
        <Notice tone="danger" className="flex items-center gap-3">
          <span className="flex-1">{(q.error as ApiError).message}</span>
          <Button size="sm" variant="ghost" onClick={() => void q.refetch()}>
            Retry
          </Button>
        </Notice>
      )}

      {tab === 'upcoming' && <Waitlists />}

      {q.isSuccess && items.length === 0 && (
        <EmptyState
          title="No games yet."
          body={tab === 'past' ? 'Games you played show up here.' : undefined}
          action={
            <Link to="/play" className="font-semibold text-court">
              Find a court
            </Link>
          }
        />
      )}

      <div className="flex flex-col gap-3">
        {items.map((b, i) => (
          <StaggerItem key={`${tab}-${b.id}`} i={i}>
            {tab === 'upcoming' ? (
              <BookingCard b={b} onAction={onAction} />
            ) : (
              <PastCard
                b={b}
                onRate={(x) => navigate(`/bookings/${x.id}/review`, { state: { t: 'rise' } })}
              />
            )}
          </StaggerItem>
        ))}
      </div>
      {q.hasNextPage && (
        <Button
          variant="ghost"
          className="self-center"
          loading={q.isFetchingNextPage}
          onClick={() => void q.fetchNextPage()}
        >
          Show more
        </Button>
      )}

      <CancelSheet booking={cancel} onClose={() => setCancel(null)} />
      <WhatsAppSheet bookingId={share} onClose={() => setShare(null)} />
      <CashSheet target={cash} onClose={() => setCash(null)} />
      <LeaveSheet booking={leave} onClose={() => setLeave(null)} />
      <InviteSheet booking={invite} onClose={() => setInvite(null)} />
      <PaymentSheet
        open={pay !== null}
        amountFils={pay?.amount ?? 0}
        onClose={() => setPay(null)}
        onPay={async (token) => {
          if (!pay) return
          payKey.current ??= idempotencyKey()
          try {
            const b = await bookingActions.pay(pay.b.id, pay.who, token, payKey.current)
            payKey.current = null
            refresh(b)
            toast(`Paid ${formatBhd(pay.amount)} by card.`)
            setPay(null)
          } catch (e) {
            if ((e as ApiError).code !== NETWORK_ERROR) payKey.current = null
            if ((e as ApiError).code !== 'CARD_DECLINED' && (e as ApiError).code !== 'CARD_INVALID')
              toast((e as ApiError).message)
            throw e
          }
        }}
      />
    </div>
  )
}
