import type { Booking, BookingPlayer } from '@/features/booking/types'
import { Avatar, Button, Chip, OwesChip } from '@/components/ui'
import { cn } from '@/lib/cn'
import { formatBhd } from '@/lib/money'
import { dayLabel } from '@/lib/time'

export type CardAction =
  | { kind: 'share' | 'calendar' | 'cancel' | 'invite' | 'leave' | 'payAll' | 'payMine'; booking: Booking }
  | { kind: 'cash'; booking: Booking; player: BookingPlayer }

const first = (n: string) => n.split(' ')[0] ?? n

function statusChip(b: Booking) {
  if (b.status === 'cancelled')
    return (
      <Chip tone="danger" small>
        {b.lateCancellation ? 'Late cancel' : 'Cancelled'}
      </Chip>
    )
  if (b.myRole === 'invitee') {
    const booker = b.players.find((p) => p.role === 'booker')
    return (
      <Chip tone="status-court" small>
        Invited by {booker ? first(booker.name) : 'a friend'}
      </Chip>
    )
  }
  return (
    <Chip tone="status-court" small>
      Confirmed
    </Chip>
  )
}

function PlayerState({ p, b }: { p: BookingPlayer; b: Booking }) {
  // a cancelled booking owes nothing: show the refund, if any (BR-52)
  if (b.status === 'cancelled')
    return p.refundedFils ? (
      <Chip tone="status-court" small>
        Refunded {formatBhd(p.refundedFils)}
      </Chip>
    ) : null
  if (p.inviteStatus === 'declined' || p.inviteStatus === 'expired')
    return (
      <Chip tone="status-neutral" small>
        {p.inviteStatus === 'declined' ? 'Declined' : 'Expired'}
      </Chip>
    )
  if (p.coveredByBooker)
    return (
      <Chip tone="status-court" small>
        {b.myRole === 'booker' ? 'Covered by you' : `Paid by ${first(b.players[0]?.name ?? 'booker')}`}
      </Chip>
    )
  if (p.paid)
    return (
      <Chip tone="selected-court" small title={p.paidMethod === 'cash' ? 'Paid at the club' : 'Paid by card'}>
        Paid<span className="sr-only">{p.paidMethod === 'cash' ? ' at the club' : ' by card'}</span>
      </Chip>
    )
  return <OwesChip>{p.inviteStatus === 'pending' ? 'Invited · owes' : 'Owes'}</OwesChip>
}

/** One upcoming booking (1h): header, players & shares, owed total, actions. */
export function BookingCard({ b, onAction }: { b: Booking; onAction: (a: CardAction) => void }) {
  const open = b.status === 'confirmed' && new Date(b.slotStart).getTime() > Date.now()
  const booker = b.myRole === 'booker'
  const me = b.myIndex !== null ? b.players[b.myIndex] : undefined
  const active = b.players.filter((p) => p.inviteStatus === 'accepted' || p.inviteStatus === 'pending')
  // the booker taps an unpaid share to mark it paid at the club, or a cash mark to undo it (BR-42)
  const cashable = (p: BookingPlayer) =>
    booker &&
    open &&
    !p.coveredByBooker &&
    (p.inviteStatus === 'accepted' || p.inviteStatus === 'pending') &&
    ((!p.paid && p.owesFils > 0) || p.paidMethod === 'cash')

  return (
    <article
      id={`booking-${b.id}`}
      tabIndex={-1}
      aria-label={`${b.club.name}, ${b.code}`}
      className="flex flex-col gap-3.5 rounded-card border border-border bg-surface p-[18px] shadow-card focus-visible:outline-2 focus-visible:outline-court"
    >
      <div className="flex flex-wrap items-start justify-between gap-2.5">
        <div>
          <h2 className="t-section m-0">{b.club.name}</h2>
          <div className="mt-0.5 text-sm font-medium text-muted">
            Court {b.court.number} · {dayLabel(b.businessDate)} · {b.timeLabel}
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="code text-xs font-semibold text-muted">{b.code}</span>
          {statusChip(b)}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <h3 className="eyebrow m-0 text-muted">
          {booker && open ? 'Players · tap to mark paid at club' : 'Players & shares'}
        </h3>
        <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-2 p-0">
          {b.players.map((p) => {
            const body = (
              <>
                <Avatar initials={p.initials} size={30} />
                <span className="min-w-0 flex-1 text-left">
                  <span className="block truncate text-[13px] font-semibold">{p.isMe ? 'You' : p.name}</span>{' '}
                  <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="money text-xs font-semibold whitespace-nowrap text-muted">
                      {formatBhd(p.shareFils)}
                    </span>{' '}
                    <PlayerState p={p} b={b} />
                  </span>
                </span>
              </>
            )
            return (
              <li key={p.index}>
                {cashable(p) ? (
                  <button
                    type="button"
                    onClick={() => onAction({ kind: 'cash', booking: b, player: p })}
                    className="flex w-full items-center gap-2.5 rounded-control bg-bg px-2.5 py-2 hover:bg-fill"
                  >
                    {body}
                    {/* the name is the visible text plus this (WCAG 2.5.3: it must contain what is shown) */}
                    <span className="sr-only">
                      {p.paidMethod === 'cash'
                        ? `, ${p.name} paid at the club. Undo`
                        : `, ${p.name} owes ${formatBhd(p.owesFils)}. Mark paid at the club`}
                    </span>
                  </button>
                ) : (
                  <div className={cn('flex items-center gap-2.5 rounded-control bg-bg px-2.5 py-2')}>
                    {body}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
        {b.status === 'confirmed' && b.owedTotalFils > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5">
            <span className="text-sm font-semibold">
              Still owed <span className="money">{formatBhd(b.owedTotalFils)}</span>
            </span>
            {booker && open && (
              <Button size="sm" onClick={() => onAction({ kind: 'payAll', booking: b })}>
                Pay remaining {formatBhd(b.owedTotalFils)}
              </Button>
            )}
            {!booker && open && b.payMode === 'share_card' && me && b.myOwesFils > 0 && (
              <Button size="sm" onClick={() => onAction({ kind: 'payMine', booking: b })}>
                Pay my share {formatBhd(b.myOwesFils)}
              </Button>
            )}
          </div>
        )}
      </div>

      {b.status === 'confirmed' && (
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="secondary" onClick={() => onAction({ kind: 'share', booking: b })}>
            Share to WhatsApp
          </Button>
          <Button size="sm" variant="ghost" onClick={() => onAction({ kind: 'calendar', booking: b })}>
            Add to calendar
          </Button>
          {booker && open && active.length < 4 && (
            <Button size="sm" variant="ghost" onClick={() => onAction({ kind: 'invite', booking: b })}>
              Invite someone
            </Button>
          )}
          {!booker && open && me && me.paidFils === 0 && (
            <Button
              size="sm"
              variant="danger-text"
              className="ml-auto"
              onClick={() => onAction({ kind: 'leave', booking: b })}
            >
              Leave game
            </Button>
          )}
          {b.canCancel && (
            <Button
              size="sm"
              variant="danger-text"
              className="ml-auto"
              onClick={() => onAction({ kind: 'cancel', booking: b })}
            >
              Cancel booking
            </Button>
          )}
        </div>
      )}
    </article>
  )
}

/** A past booking: status and either "Rate your game" or the stars you gave. */
export function PastCard({ b, onRate }: { b: Booking; onRate: (b: Booking) => void }) {
  const status =
    b.status === 'no_show'
      ? 'No-show'
      : b.status === 'cancelled'
        ? b.lateCancellation
          ? 'Late cancel'
          : 'Cancelled'
        : 'Completed'
  return (
    <article className="flex flex-wrap items-center gap-3.5 rounded-card border border-border bg-surface p-[18px]">
      <div className="min-w-[200px] flex-1">
        <h2 className="t-section m-0">{b.club.name}</h2>
        <div className="mt-0.5 text-sm font-medium text-muted">
          Court {b.court.number} · {dayLabel(b.businessDate)} · {b.timeLabel} · {status}
        </div>
      </div>
      {b.reviewable && (
        <Button onClick={() => onRate(b)} className="font-bold">
          Rate your game
        </Button>
      )}
      {b.myRating !== null && (
        <div
          className="text-[15px] font-bold text-court"
          role="img"
          aria-label={`You rated it ${b.myRating} out of 5`}
        >
          {'★★★★★'.slice(0, b.myRating)}
          {'☆☆☆☆☆'.slice(0, 5 - b.myRating)}
        </div>
      )}
    </article>
  )
}
