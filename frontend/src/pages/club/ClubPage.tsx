import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import type { ApiError } from '@/api/client'
import { usePageTitle } from '@/app/usePageTitle'
import { useAuth } from '@/auth/context'
import { Button, Notice, Skeleton, Stars } from '@/components/ui'
import { Sheet } from '@/components/ui/Sheet'
import { useToast } from '@/components/ui/toast-context'
import { CourtCanvas } from '@/components/three/CourtCanvas'
import type { CourtState } from '@/components/three/courtSpec'
import { ReportReviewSheet } from '@/features/clubs/ReportReviewSheet'
import { WaitlistSheet, type WaitlistTarget } from '@/features/booking/WaitlistSheet'
import { useAvailability, useClub, useClubReviews, type Availability } from '@/features/clubs/api'
import { cn } from '@/lib/cn'
import { formatBhd, parseBhd } from '@/lib/money'
import { useRovingRadio } from '@/lib/useRovingRadio'
import { addDays, bahrainYmd, dayLabel, dayTile, dayTileLabel, hhmm, range } from '@/lib/time'
import { NotFound } from '@/pages/NotFound'
import { AvailabilityGrid } from './AvailabilityGrid'

function courtStatesAt(a: Availability, slot: number | null): CourtState[] {
  return a.courts.map((_, i) => {
    if (slot === null) return 'free'
    const s = a.cells[i]?.[slot]?.status
    return s === 'free' ? 'free' : s === 'blocked' || s === 'closed' ? 'blocked' : 'booked'
  })
}

function VerifySheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Sheet
      open={open}
      onOpenChange={(o) => !o && onClose()}
      title="Verify your email to book"
      description="We sent you a link when you registered. Open it, then come back to book this court."
    >
      <Button size="lg" variant="ghost" onClick={onClose}>
        OK
      </Button>
    </Sheet>
  )
}

function Reviews({ slug, count }: { slug: string; count: number }) {
  const reviews = useClubReviews(slug)
  const [all, setAll] = useState(false)
  const [report, setReport] = useState<string | null>(null)
  const { user } = useAuth()
  const navigate = useNavigate()
  const items = reviews.data?.pages.flatMap((p) => p.items) ?? []
  if (!items.length) return null
  const onReport = (id: string) => {
    if (!user) navigate(`/login?next=${encodeURIComponent(`/clubs/${slug}`)}`, { state: { t: 'zoom' } })
    else {
      setAll(false)
      setReport(id)
    }
  }
  const card = (rv: (typeof items)[number]) => (
    <article key={rv.id} className="flex flex-col gap-1.5 rounded-card border border-border bg-surface p-4">
      <h3 className="sr-only">Review by {rv.authorName}</h3>
      <Stars value={rv.rating} className="text-[13px] font-bold" />
      {rv.comment && <p className="m-0 text-sm leading-[1.45] font-medium">{rv.comment}</p>}
      <div className="flex items-center justify-between gap-2 text-xs font-medium text-muted">
        <span>{rv.authorName} · played here</span>
        {!rv.mine && (
          <button
            type="button"
            onClick={() => onReport(rv.id)}
            className="-my-3 min-h-11 px-1 font-semibold text-muted underline-offset-2 hover:underline"
            aria-label={`Report ${rv.authorName}'s review`}
          >
            Report
          </button>
        )}
      </div>
    </article>
  )
  return (
    <section aria-labelledby="reviews-h" className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="reviews-h" className="t-section m-0">
          Reviews
        </h2>
        {count > 3 && (
          <button
            type="button"
            onClick={() => setAll(true)}
            className="min-h-11 text-[13px] font-semibold text-court"
          >
            See all {count} reviews
          </button>
        )}
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-3">
        {items.slice(0, 3).map(card)}
      </div>
      <ReportReviewSheet reviewId={report} onClose={() => setReport(null)} />
      <Sheet open={all} onOpenChange={setAll} title={`${count} reviews`}>
        <div className="flex flex-col gap-3">
          {items.map(card)}
          {reviews.hasNextPage && (
            <Button
              variant="ghost"
              loading={reviews.isFetchingNextPage}
              onClick={() => void reviews.fetchNextPage()}
            >
              Show more reviews
            </Button>
          )}
        </div>
      </Sheet>
    </section>
  )
}

/** 1e Club page: one selection (date, slot, court) shared by the 3D picker, tiles, chips and grid; in the URL. */
export default function ClubPage() {
  const { slug = '' } = useParams()
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const toast = useToast()
  const { user } = useAuth()
  const today = bahrainYmd()
  const date = params.get('date') ?? today
  const slotParam = params.get('slot')
  const courtParam = params.get('court')
  const club = useClub(slug)
  const avail = useAvailability(slug, date)
  const [wait, setWait] = useState<WaitlistTarget | null>(null)
  const [verify, setVerify] = useState(false)
  usePageTitle(club.data?.name ?? 'Club')

  const a = avail.data
  const visible = useMemo(
    () =>
      a
        ? a.slots
            .map((s, i) => ({ s, i }))
            .filter(({ s }) => s.status !== 'past' && s.status !== 'closed')
            .map(({ i }) => i)
        : [],
    [a],
  )
  const slot = a && slotParam ? a.slots.findIndex((s) => s.start === slotParam) : -1
  const slotI = slot >= 0 ? slot : null
  const courtI = a && courtParam ? a.courts.findIndex((c) => String(c.number) === courtParam) : -1
  const rawCourt = courtI >= 0 ? courtI : null
  const cellFree = (c: number, s: number) => a?.cells[c]?.[s]?.status === 'free'
  /** the URL court only counts while it is free at the picked slot */
  const court = rawCourt !== null && (slotI === null || cellFree(rawCourt, slotI)) ? rawCourt : null
  const ready = a !== undefined && slotI !== null && court !== null && cellFree(court, slotI)

  const set = (patch: { slot?: string | null; court?: number | null; date?: string }) =>
    setParams(
      (cur) => {
        const n = new URLSearchParams(cur)
        if (patch.date !== undefined) {
          n.set('date', patch.date)
          n.delete('slot')
          n.delete('court')
        }
        if (patch.slot) n.set('slot', patch.slot)
        else if (patch.slot === null) n.delete('slot')
        if (patch.court != null) n.set('court', String(patch.court))
        else if (patch.court === null) n.delete('court')
        return n
      },
      { replace: true },
    )

  // polling: the picked cell got booked by someone else
  const lastOk = useRef(false)
  useEffect(() => {
    if (!a || slotI === null || rawCourt === null) {
      lastOk.current = false
      return
    }
    const free = cellFree(rawCourt, slotI)
    if (lastOk.current && !free) {
      toast(
        `Court ${a.courts[rawCourt]!.number} at ${hhmm(a.slots[slotI]!.start)} was just booked. Pick another court.`,
      )
      set({ court: null })
    }
    lastOk.current = free
  }, [a, slotI, rawCourt]) // eslint-disable-line react-hooks/exhaustive-deps

  const pickSlot = (i: number) => {
    if (!a) return
    const s = a.slots[i]!
    if (s.status === 'full') {
      setWait({
        clubId: a.clubId,
        clubName: club.data?.name,
        slotStart: s.start,
        courtId: null,
        waiting: s.waiting,
      })
      return
    }
    set({ slot: s.start, court: court !== null && cellFree(court, i) ? a.courts[court]!.number : null })
  }
  const pickCourt = (c: number) => {
    if (!a) return
    if (slotI !== null && !cellFree(c, slotI)) {
      const st = a.cells[c]?.[slotI]?.status
      if (st === 'booked') {
        setWait({
          clubId: a.clubId,
          slotStart: a.slots[slotI]!.start,
          courtId: a.courts[c]!.id,
          courtNumber: a.courts[c]!.number,
          waiting: a.slots[slotI]!.waiting,
        })
      }
      return
    }
    set({ court: a.courts[c]!.number })
  }
  const pickCell = (s: number, c: number) => {
    if (!a) return
    if (cellFree(c, s)) set({ slot: a.slots[s]!.start, court: a.courts[c]!.number })
    else if (a.cells[c]?.[s]?.status === 'booked')
      setWait({
        clubId: a.clubId,
        slotStart: a.slots[s]!.start,
        courtId: a.courts[c]!.id,
        courtNumber: a.courts[c]!.number,
        waiting: a.slots[s]!.waiting,
      })
  }
  // ARIA radio-group keys: one tab stop, arrows move and select (full slots and taken courts are skipped)
  const timeRadio = useRovingRadio(
    visible.length,
    slotI !== null && visible.includes(slotI) ? visible.indexOf(slotI) : null,
    (j) => pickSlot(visible[j]!),
    (j) => a?.slots[visible[j]!]?.status === 'full',
  )
  const courtRadio = useRovingRadio(
    a?.courts.length ?? 0,
    court,
    pickCourt,
    (c) => slotI !== null && !cellFree(c, slotI),
  )
  if ((club.error as ApiError | null)?.status === 404) return <NotFound />
  const onContinue = () => {
    if (!ready || !a || slotI === null || court === null) return
    const to = `/clubs/${slug}/book?date=${date}&slot=${encodeURIComponent(a.slots[slotI]!.start)}&court=${a.courts[court]!.number}`
    if (!user) return navigate(`/login?next=${encodeURIComponent(to)}`, { state: { t: 'zoom' } })
    if (user.role !== 'player') return toast('Log in with a player account to book.')
    if (!user.emailVerified) return setVerify(true)
    navigate(to, { state: { t: 'fwd' } })
  }

  const c = club.data
  const selSlot = a && slotI !== null ? a.slots[slotI]! : null
  const freeAt = a && slotI !== null ? a.courts.filter((_, i) => cellFree(i, slotI)).length : 0
  const states = a ? courtStatesAt(a, slotI) : []
  const days = Array.from({ length: Math.min(14, c?.bookingHorizonDays ?? 7) }, (_, i) => addDays(today, i))

  let ctaTitle = 'Pick a time, then a court'
  let ctaSub = 'Free courts glow when you pick a time'
  if (a && selSlot && court === null) {
    ctaTitle = 'Now tap a free court'
    ctaSub = `${dayLabel(date)} · ${range(selSlot.start, selSlot.end)}`
  } else if (a && selSlot && court !== null) {
    ctaTitle = `Court ${a.courts[court]!.number} · ${range(selSlot.start, selSlot.end)}`
    ctaSub = `${dayLabel(date)} · ${formatBhd(parseBhd(a.cells[court]![slotI!]!.price))} for the court`
  }

  return (
    <div className="relative flex flex-1 flex-col">
      <div className="page flex flex-col gap-[18px] !pt-3 !pb-[120px]" style={{ maxWidth: 1160 }}>
        <Link to="/play" state={{ t: 'back' }} className="self-start py-1 text-sm font-semibold text-muted">
          ← All clubs
        </Link>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,380px),1fr))] items-start gap-5">
          <div className="relative h-[clamp(300px,52svh,440px)] overflow-hidden rounded-card border border-border bg-surface shadow-card">
            {a && (
              <CourtCanvas
                mode="picker"
                courtStates={states}
                selected={court}
                onCourtPick={pickCourt}
                className="absolute inset-0"
                summary={
                  selSlot
                    ? `${court !== null ? `Court ${a.courts[court]!.number} selected. ` : ''}${freeAt} of ${a.courts.length} courts free at ${hhmm(selSlot.start)}.`
                    : undefined
                }
              />
            )}
            <div className="pointer-events-none absolute top-3 left-3 rounded-control border border-border bg-surface px-3 py-[7px] text-xs font-semibold whitespace-nowrap">
              {selSlot && a
                ? `${hhmm(selSlot.start)} · ${freeAt} of ${a.courts.length} courts free`
                : 'Pick a time to see which courts are free'}
            </div>
            <div className="pointer-events-none absolute bottom-3 left-3 flex gap-2.5 rounded-control bg-surface px-3 py-[7px] text-[11px] font-semibold whitespace-nowrap">
              <span className="flex items-center gap-[5px]">
                <span aria-hidden="true" className="size-2 rounded-full bg-court" />
                Free
              </span>
              <span className="flex items-center gap-[5px]">
                <span aria-hidden="true" className="size-2 rounded-full bg-lime" />
                Booked
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-4">
            {c ? (
              <div>
                <div className="eyebrow text-muted">
                  {c.area} · {c.governorate} · {c.type}
                </div>
                <h1 className="t-club-h1 mt-1.5 mb-0">{c.name}</h1>
                <div className="mt-2 text-sm font-medium text-muted">
                  ★ {c.rating?.toFixed(1) ?? 'New'} ({c.reviewCount} review{c.reviewCount === 1 ? '' : 's'}) ·{' '}
                  {c.hoursLabel}
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <Skeleton height={12} className="w-1/3" />
                <Skeleton height={40} className="w-3/4" />
              </div>
            )}
            {c && c.amenities.length > 0 && (
              <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
                {c.amenities.map((x) => (
                  <li
                    key={x}
                    className="rounded-control bg-fill px-[11px] py-1.5 text-xs font-medium whitespace-nowrap"
                  >
                    {x}
                  </li>
                ))}
              </ul>
            )}
            {c && c.photos.length > 0 && (
              <ul aria-label="Photos" className="m-0 flex list-none gap-2 overflow-x-auto p-0 pb-0.5">
                {c.photos.map((p) => (
                  <li key={p.url} className="flex-none">
                    <img
                      src={p.url}
                      alt={p.alt}
                      loading="lazy"
                      decoding="async"
                      className="block h-[120px] w-[180px] rounded-card border border-border bg-fill object-cover"
                    />
                  </li>
                ))}
              </ul>
            )}

            <div role="group" aria-label="Date" className="flex gap-1.5 overflow-x-auto pb-0.5">
              {days.map((d) => {
                const [day, num] = dayTile(d)
                const on = d === date
                return (
                  <button
                    key={d}
                    type="button"
                    aria-pressed={on}
                    aria-label={dayTileLabel(d)}
                    onClick={() => set({ date: d })}
                    className={cn(
                      'flex w-12 flex-none flex-col items-center rounded-control border py-1.5',
                      on ? 'border-ink bg-court-deep text-white' : 'border-border bg-surface',
                    )}
                  >
                    <span className={cn('text-[10px] font-medium', on ? 'opacity-80' : 'text-muted')}>
                      {day}
                    </span>{' '}
                    <span className="text-[15px] font-bold">{num}</span>
                  </button>
                )
              })}
            </div>

            <section aria-labelledby="pick-time" className="flex flex-col gap-2">
              <h2 id="pick-time" className="eyebrow m-0 text-muted">
                1 · Pick a time · {dayLabel(date)}
              </h2>
              {avail.isPending && <Skeleton height={120} />}
              {avail.isError && !a && (
                <Notice tone="danger" className="flex items-center gap-3">
                  <span className="flex-1">{(avail.error as ApiError).message}</span>
                  <Button size="sm" variant="ghost" onClick={() => void avail.refetch()}>
                    Retry
                  </Button>
                </Notice>
              )}
              {a && (a.closed || visible.length === 0) && (
                <Notice tone="neutral">
                  {a.closed
                    ? `Closed${a.specialLabel ? ` · ${a.specialLabel}` : ''}.`
                    : 'No more slots today.'}{' '}
                  Try another day.
                </Notice>
              )}
              {a && visible.length > 0 && (
                <div role="radiogroup" aria-label="Time" className="grid grid-cols-3 gap-2">
                  {visible.map((i, j) => {
                    const s = a.slots[i]!
                    const on = slotI === i
                    const full = s.status === 'full'
                    return (
                      <button
                        key={s.start}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        aria-label={`${hhmm(s.start)}, ${full ? 'full, join the waitlist' : `${s.freeCourts} free, ${formatBhd(parseBhd(s.price))}`}${s.hot ? ', moving fast' : ''}`}
                        onClick={() => pickSlot(i)}
                        {...timeRadio(j)}
                        className={cn(
                          'relative rounded-control border p-2.5 text-left',
                          on
                            ? 'border-ink bg-court-deep text-white'
                            : full
                              ? 'border-dashed border-border bg-bg text-muted'
                              : 'border-border bg-surface',
                        )}
                      >
                        <span className={cn('block text-base font-bold', full && !on && 'line-through')}>
                          {hhmm(s.start)}
                        </span>
                        <span
                          className={cn('block text-[11px] font-medium', on ? 'opacity-75' : 'text-court')}
                        >
                          {full
                            ? 'Full · waitlist'
                            : `${s.freeCourts} free · ${formatBhd(parseBhd(s.price))}`}
                        </span>
                        {s.hot && !full && !on && (
                          <span className="absolute top-2 right-2 rounded-control bg-lime px-[7px] py-0.5 text-[10px] font-bold text-ink">
                            Hot
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
              )}
            </section>

            {a && (
              <section aria-labelledby="pick-court" className="flex flex-col gap-2">
                <h2 id="pick-court" className="eyebrow m-0 text-muted">
                  2 · Tap a court in 3D, or here
                </h2>
                <div role="radiogroup" aria-label="Court" className="flex flex-wrap gap-2">
                  {a.courts.map((ct, i) => {
                    const taken = slotI !== null && !cellFree(i, slotI)
                    const on = court === i && !taken
                    return (
                      <button
                        key={ct.id}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        onClick={() => pickCourt(i)}
                        {...courtRadio(i)}
                        className={cn(
                          'rounded-control border px-4 py-[9px] text-[13px] whitespace-nowrap',
                          on
                            ? 'border-lime bg-lime font-semibold text-ink'
                            : taken
                              ? 'border-neutral-tint bg-neutral-tint font-medium text-court'
                              : 'border-border bg-surface font-medium',
                        )}
                      >
                        {on && <span aria-hidden="true">✓ </span>}
                        Court {ct.number}
                        {taken ? ' · taken' : ''}
                      </button>
                    )
                  })}
                </div>
              </section>
            )}
          </div>
        </div>

        {a && visible.length > 0 && (
          <section
            aria-labelledby="grid-h"
            className="flex flex-col gap-3 rounded-card border border-border bg-surface p-[18px]"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2.5">
              <h2 id="grid-h" className="t-section m-0">
                All courts · {dayLabel(date)}
              </h2>
              {a.peakLabel && <div className="text-xs font-medium text-muted">{a.peakLabel}</div>}
            </div>
            <AvailabilityGrid
              data={a}
              slotIdx={visible}
              selected={slotI !== null && court !== null ? { slot: slotI, court } : null}
              onPick={pickCell}
            />
          </section>
        )}

        {c && <Reviews slug={slug} count={c.reviewCount} />}
      </div>

      <div className="sticky bottom-[var(--tabbar-h,0px)] z-[5] flex justify-center bg-[linear-gradient(180deg,rgb(244_246_249/0),var(--color-bg)_30%)] px-[clamp(12px,3cqw,40px)] pt-3 pb-3.5">
        <div className="flex w-full max-w-[1080px] items-center gap-3 rounded-card bg-court-deep py-3 pr-3 pl-[18px] text-white">
          <div className="min-w-0 flex-1" aria-live="polite">
            <div className="truncate text-sm font-semibold">{ctaTitle}</div>
            <div className="text-xs font-medium opacity-70">{ctaSub}</div>
          </div>
          <Button
            onClick={onContinue}
            disabled={!ready}
            className="px-[22px] disabled:!bg-muted disabled:!text-bg disabled:!border-muted"
          >
            Continue
          </Button>
        </div>
      </div>

      <WaitlistSheet target={wait} onClose={() => setWait(null)} />
      <VerifySheet open={verify} onClose={() => setVerify(false)} />
    </div>
  )
}
