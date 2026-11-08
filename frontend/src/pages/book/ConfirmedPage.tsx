import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import type { ApiError } from '@/api/client'
import { usePageTitle } from '@/app/usePageTitle'
import { useAuth } from '@/auth/context'
import { Avatar, Button, Notice, Skeleton } from '@/components/ui'
import { useToast } from '@/components/ui/toast-context'
import { CourtCanvas } from '@/components/three/CourtCanvas'
import { downloadIcs, useBooking } from '@/features/booking/api'
import type { Booking } from '@/features/booking/types'
import { WhatsAppSheet } from '@/features/booking/WhatsAppSheet'
import { formatBhd } from '@/lib/money'
import { dayLabel } from '@/lib/time'
import { NotFound } from '@/pages/NotFound'

function payLine(b: Booking): string {
  const others = b.players.filter((p) => p.index !== b.myIndex).reduce((s, p) => s + p.owesFils, 0)
  if (b.payMode === 'share_card')
    return others > 0
      ? `Paid ${formatBhd(b.myShareFils)} by card · friends owe ${formatBhd(others)}`
      : `Paid ${formatBhd(b.myShareFils)} by card`
  if (b.payMode === 'full_card') return `Paid ${formatBhd(b.priceFils)} by card`
  return `Pay ${formatBhd(b.priceFils)} at the club`
}

/** 1g Confirmation: celebration canvas (tap for confetti) beside the ticket; share, calendar, My bookings. */
export default function ConfirmedPage() {
  const { id = '' } = useParams()
  const { user } = useAuth()
  const toast = useToast()
  const q = useBooking(id)
  const [share, setShare] = useState(false)
  const [ics, setIcs] = useState(false)
  usePageTitle('Booking confirmed')
  const b = q.data
  if ((q.error as ApiError | null)?.status === 404) return <NotFound />

  const first = user?.name.split(' ')[0] ?? 'friend'
  const invitees = b?.players.filter((p) => p.role === 'invitee') ?? []

  const onIcs = async () => {
    if (!b) return
    setIcs(true)
    try {
      toast(`${await downloadIcs(b)} downloaded`)
    } catch (e) {
      toast((e as ApiError).message)
    } finally {
      setIcs(false)
    }
  }

  return (
    <div className="grid flex-1 grid-cols-[repeat(auto-fit,minmax(min(100%,380px),1fr))]">
      <div className="relative min-h-[clamp(300px,46svh,100%)] bg-bg">
        <CourtCanvas
          mode="celebrate"
          className="size-full !absolute inset-0"
          summary={b ? `Celebration over Court ${b.court.number}. Tap for more confetti.` : undefined}
        />
        <div className="pointer-events-none absolute top-3.5 left-3.5 rounded-control bg-surface px-3 py-[7px] text-xs font-semibold whitespace-nowrap">
          Tap for more confetti
        </div>
      </div>

      <div className="flex flex-col justify-center gap-4 px-[clamp(18px,3cqw,48px)] pt-6 pb-8">
        <div className="eyebrow text-court">Booking confirmed</div>
        <h1 className="t-confirm m-0">Locked in, {first}.</h1>
        {q.isPending && <Skeleton height={190} />}
        {q.isError && !b && <Notice tone="danger">{(q.error as ApiError).message}</Notice>}
        {b && (
          <section
            aria-label="Your booking"
            className="flex flex-col gap-3 rounded-card border border-border bg-surface p-[18px]"
          >
            <div className="flex items-center justify-between gap-2.5">
              <div>
                <div className="text-xs font-medium text-muted">Booking code</div>
                <div className="code text-[26px] font-bold tracking-[.04em]">{b.code}</div>
              </div>
              <div className="text-right">
                <div className="text-xs font-medium text-muted">Your share</div>
                <div className="money text-lg font-bold text-court">{formatBhd(b.myShareFils)}</div>
              </div>
            </div>
            <div className="h-px bg-border" />
            <div className="text-[15px] font-semibold">
              {b.club.name} · Court {b.court.number}
            </div>
            <div className="text-sm font-medium text-muted">
              {dayLabel(b.businessDate)} · {b.timeLabel}
            </div>
            <div className="text-sm font-medium text-muted">{payLine(b)}</div>
            {invitees.length > 0 && (
              <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
                {invitees.map((p) => (
                  <li
                    key={p.index}
                    className="flex items-center gap-1.5 rounded-control bg-lime-tint py-[5px] pr-2.5 pl-[5px] text-xs font-semibold"
                  >
                    <Avatar initials={p.initials} size={22} tone="lime" />
                    {p.name.split(' ')[0]} · invite sent
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
        <div className="flex flex-wrap gap-2.5">
          <Button
            size="lg"
            variant="secondary"
            className="min-w-[180px] flex-1"
            disabled={!b}
            onClick={() => setShare(true)}
          >
            Share to WhatsApp
          </Button>
          <Button
            size="lg"
            variant="ghost"
            className="min-w-[150px] flex-1"
            disabled={!b}
            loading={ics}
            onClick={() => void onIcs()}
          >
            Add to calendar
          </Button>
        </div>
        <Link
          to="/bookings"
          state={{ t: 'fwd' }}
          className="self-start py-1 text-sm font-semibold text-court"
        >
          View in My bookings →
        </Link>
      </div>
      <WhatsAppSheet bookingId={share && b ? b.id : null} onClose={() => setShare(false)} />
    </div>
  )
}
