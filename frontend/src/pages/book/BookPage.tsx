import * as RadioGroup from '@radix-ui/react-radio-group'
import { useQueryClient } from '@tanstack/react-query'
import { useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { idempotencyKey, NETWORK_ERROR, type ApiError } from '@/api/client'
import { qk } from '@/api/keys'
import { usePageTitle } from '@/app/usePageTitle'
import { useAuth } from '@/auth/context'
import { Avatar, Button, Notice, Skeleton } from '@/components/ui'
import { InvitePicker, MAX_INVITEES } from '@/features/booking/InvitePicker'
import { PaymentSheet } from '@/features/booking/PaymentSheet'
import { SlotTakenSheet } from '@/features/booking/SlotTakenSheet'
import { WaitlistSheet, type WaitlistTarget } from '@/features/booking/WaitlistSheet'
import {
  createBooking,
  type Alternatives,
  type AltSlot,
  type BookingBody,
  type Invitee,
} from '@/features/booking/api'
import type { Booking, PayMode } from '@/features/booking/types'
import { useAvailability, useClub } from '@/features/clubs/api'
import { cn } from '@/lib/cn'
import { formatBhd, parseBhd } from '@/lib/money'
import { equalSplit, leftover } from '@/lib/split'
import { bahrainYmd, dayLabel, hhmm, range } from '@/lib/time'

const MODES: Array<{ id: PayMode; title: string; sub: (me: string, all: string) => string }> = [
  {
    id: 'share_card',
    title: 'Pay my share now',
    sub: (me) => `${me} by card. Friends pay their share in the app or at the club.`,
  },
  {
    id: 'full_card',
    title: 'Pay the full court now',
    sub: (_, all) => `${all} by card. Friends settle with you.`,
  },
  { id: 'at_club', title: 'Pay at the club', sub: () => 'Nothing now. Pay cash or card at the desk.' },
]

/** 1f Who's playing + Pay. Nothing is held while the player is here; the booking is created on confirm. */
export default function BookPage() {
  const { slug = '' } = useParams()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const { user } = useAuth()
  const date = params.get('date') ?? bahrainYmd()
  const slotStart = params.get('slot') ?? ''
  const courtNo = params.get('court') ?? ''
  const club = useClub(slug)
  const avail = useAvailability(slug, date)
  usePageTitle("Who's playing?")

  const location = useLocation()
  // "Your usual" on Play hands over its crew as invitees (P-29); the player can still remove them
  const [invitees, setInvitees] = useState<Invitee[]>(
    () => (location.state as { invite?: Invitee[] } | null)?.invite?.slice(0, 3) ?? [],
  )
  const [modePicked, setModePicked] = useState<PayMode | null>(null)
  const [paying, setPaying] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [race, setRace] = useState<{ courtNumber: number; start: string; courtId: string } | null>(null)
  const [alts, setAlts] = useState<Alternatives | null>(null)
  const [wait, setWait] = useState<WaitlistTarget | null>(null)
  // One key per attempt: the server replays a stored 4xx for a reused key, so only a network retry of the
  // same request reuses it. `sig` is the body as the server hashes it (card token left out).
  const keyRef = useRef<{ key: string; sig: string } | null>(null)

  const a = avail.data
  const c = club.data
  const si = a ? a.slots.findIndex((s) => s.start === slotStart) : -1
  const ci = a ? a.courts.findIndex((k) => String(k.number) === courtNo) : -1
  const slot = si >= 0 ? a!.slots[si]! : null
  const court = ci >= 0 ? a!.courts[ci]! : null
  const cell = si >= 0 && ci >= 0 ? a!.cells[ci]?.[si] : undefined
  const priceFils = cell ? parseBhd(cell.price) : 0
  const n = invitees.length + 1
  const shares = useMemo(() => equalSplit(priceFils || 0, n), [priceFils, n])
  const left = leftover(priceFils, n)
  const mode: PayMode = modePicked ?? (invitees.length ? 'share_card' : 'full_card')
  const nowFils = mode === 'share_card' ? shares[0]! : mode === 'full_card' ? priceFils : 0
  const unavailable = a !== undefined && (!slot || !court || (cell?.status !== 'free' && !busy && !race))

  const book = async (cardToken?: string) => {
    if (!slot || !court) return
    setError(null)
    const body: BookingBody = {
      courtId: court.id,
      slotStart: slot.start,
      payMode: mode,
      ...(cardToken ? { cardToken } : {}),
      invitees: invitees.map((i) => (i.userId ? { userId: i.userId } : { email: i.email! })),
    }
    const sig = JSON.stringify({ ...body, cardToken: undefined, hasCard: Boolean(cardToken) })
    if (keyRef.current?.sig !== sig) keyRef.current = { key: idempotencyKey(), sig }
    let b: Booking
    try {
      b = await createBooking(body, keyRef.current.key)
    } catch (err) {
      const ae = err as ApiError
      if (ae.code !== NETWORK_ERROR) keyRef.current = null
      if (ae.code === 'CARD_DECLINED' || ae.code === 'CARD_INVALID') throw ae // stays in the payment sheet
      setPaying(false)
      if (ae.code === 'SLOT_TAKEN') {
        setAlts((ae.details.alternatives as Alternatives | undefined) ?? null)
        setRace({ courtNumber: court.number, start: slot.start, courtId: court.id })
        void qc.invalidateQueries({ queryKey: qk.availabilityAll })
      } else {
        setError(ae.message)
      }
      throw ae
    }
    keyRef.current = null
    qc.setQueryData(qk.booking(b.id), b)
    void qc.invalidateQueries({ queryKey: qk.availabilityAll })
    void qc.invalidateQueries({ queryKey: qk.bookingsAll })
    navigate(`/bookings/${b.id}/confirmed`, { replace: true, state: { t: 'flip' } })
  }

  const onConfirm = () => {
    if (mode === 'at_club') {
      setBusy(true)
      book()
        .catch(() => undefined)
        .finally(() => setBusy(false))
    } else {
      setError(null)
      setPaying(true)
    }
  }

  const takeAlt = (alt: AltSlot) => {
    setRace(null)
    setAlts(null)
    const d = alt.slug === slug ? date : bahrainYmd(alt.start)
    navigate(
      `/clubs/${alt.slug}/book?date=${d}&slot=${encodeURIComponent(alt.start)}&court=${alt.courtNumber}`,
      {
        replace: true,
      },
    )
  }

  const cta =
    mode === 'at_club' ? `Confirm booking · ${formatBhd(priceFils)}` : `Confirm & pay ${formatBhd(nowFils)}`

  let hotNote: string | null = null
  if (slot?.hot) {
    const t = hhmm(slot.start)
    hotNote =
      slot.freeCourts <= 1
        ? `${t} is moving fast. Only one court left.`
        : slot.waiting > 0
          ? `${t} is moving fast. ${slot.waiting} ${slot.waiting === 1 ? 'person is' : 'people are'} on the waitlist.`
          : `${t} is moving fast.`
  }

  return (
    <div className="page flex flex-col gap-[18px] !pt-3 !pb-10" style={{ maxWidth: 1080 }}>
      <Link
        to={`/clubs/${slug}?date=${date}&slot=${encodeURIComponent(slotStart)}&court=${courtNo}`}
        state={{ t: 'back' }}
        className="self-start py-1 text-sm font-semibold text-muted"
      >
        ← {c?.name ?? 'Club'}
      </Link>
      <h1 className="t-h1 m-0">Who's playing?</h1>

      {(avail.isPending || club.isPending) && <Skeleton height={260} />}
      {unavailable && (
        <Notice tone="danger">
          That court isn't free at that time any more.{' '}
          <Link className="underline" to={`/clubs/${slug}?date=${date}`}>
            Pick another court
          </Link>
          .
        </Notice>
      )}

      {a && c && slot && court && (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,320px),1fr))] items-start gap-4">
          <section
            aria-labelledby="your-court"
            className="flex flex-col gap-3 rounded-card bg-court-deep p-5 text-white"
          >
            <h2 id="your-court" className="eyebrow m-0 opacity-65">
              Your court
            </h2>
            <div className="t-sheet">{c.name}</div>
            <dl className="m-0 grid grid-cols-2 gap-2.5 text-sm font-medium">
              {[
                ['Court', `Court ${court.number} · ${c.type}`],
                ['Date', dayLabel(date)],
                ['Time', range(slot.start, slot.end)],
                ['Court price', formatBhd(priceFils)],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className="text-xs opacity-60">{k}</dt>
                  <dd className="m-0">{v}</dd>
                </div>
              ))}
            </dl>
            {hotNote && (
              <div className="rounded-cell bg-lime px-3 py-2.5 text-[13px] font-semibold text-ink">
                {hotNote}
              </div>
            )}
          </section>

          <section
            aria-labelledby="invite-h"
            className="flex flex-col gap-3.5 rounded-card border border-border bg-surface p-5 shadow-card"
          >
            <div className="flex items-baseline justify-between">
              <h2 id="invite-h" className="t-section m-0">
                Invite your friends
              </h2>
              <div className="text-xs font-semibold text-muted" aria-live="polite">
                {n} of {MAX_INVITEES + 1}
              </div>
            </div>
            <InvitePicker value={invitees} onChange={setInvitees} />
            <div className="h-px bg-border" />
            <h3 className="eyebrow m-0 text-muted">Cost split</h3>
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {[{ key: 'me', name: 'You (booker)', initials: user?.initials ?? 'YO' }, ...invitees].map(
                (p, i) => (
                  <li key={p.key} className="flex items-center gap-2.5">
                    <Avatar initials={p.initials} size={34} />
                    <span className="flex-1 truncate text-sm font-semibold">{p.name}</span>
                    <span className="money text-[15px] font-bold">{formatBhd(shares[i]!)}</span>
                  </li>
                ),
              )}
            </ul>
            <p className="m-0 text-xs font-medium text-muted">
              {left
                ? `${left} leftover fils go to you, so the shares add up to exactly ${formatBhd(priceFils)}.`
                : `Split evenly. Shares add up to exactly ${formatBhd(priceFils)}.`}
            </p>

            <div className="h-px bg-border" />
            <h3 id="pay-h" className="eyebrow m-0 text-muted">
              How do you want to pay?
            </h3>
            <RadioGroup.Root
              aria-labelledby="pay-h"
              value={mode}
              onValueChange={(v) => setModePicked(v as PayMode)}
              className="flex flex-col gap-2"
            >
              {MODES.map((m) => (
                <RadioGroup.Item
                  key={m.id}
                  value={m.id}
                  className={cn(
                    'flex items-start gap-3 rounded-control border p-3 text-left',
                    mode === m.id ? 'border-court bg-court-tint' : 'border-border bg-surface',
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      'mt-0.5 grid size-[18px] flex-none place-items-center rounded-full border-2',
                      mode === m.id ? 'border-court' : 'border-border-strong',
                    )}
                  >
                    <RadioGroup.Indicator className="size-2 rounded-full bg-court" />
                  </span>
                  <span className="flex flex-col gap-0.5">
                    <span className="text-sm font-semibold">{m.title}</span>
                    <span className="text-xs font-medium text-muted">
                      {m.sub(formatBhd(shares[0]!), formatBhd(priceFils))}
                    </span>
                  </span>
                </RadioGroup.Item>
              ))}
            </RadioGroup.Root>
            <p className="m-0 text-xs font-medium text-muted">
              Free cancellation until {c.cancellationDeadlineHours} hours before. After that, card payments
              aren't refunded.
            </p>
            {error && (
              <Notice tone="danger" role="alert">
                {error}
              </Notice>
            )}
            <Button size="lg" className="mt-1" loading={busy} disabled={unavailable} onClick={onConfirm}>
              {cta}
            </Button>
          </section>
        </div>
      )}

      <PaymentSheet
        open={paying}
        amountFils={nowFils}
        onClose={() => setPaying(false)}
        onPay={(tok) => book(tok)}
      />
      <SlotTakenSheet
        lost={race}
        alternatives={alts}
        onTake={takeAlt}
        onWaitlist={() => {
          if (!a || !race) return
          setWait({
            clubId: a.clubId,
            clubName: c?.name,
            slotStart: race.start,
            courtId: race.courtId,
            courtNumber: race.courtNumber,
          })
          setRace(null)
        }}
        onClose={() => setRace(null)}
      />
      <WaitlistSheet target={wait} onClose={() => setWait(null)} />
    </div>
  )
}
