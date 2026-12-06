import { useMutation, useQuery } from '@tanstack/react-query'
import { m as motion, useReducedMotionConfig } from 'framer-motion'
import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { api, type ApiError } from '@/api/client'
import { usePageTitle } from '@/app/usePageTitle'
import { useAuth } from '@/auth/context'
import { Button, Notice, Skeleton } from '@/components/ui'
import { useToast } from '@/components/ui/toast-context'
import type { BookingPage } from '@/features/booking/types'
import { WaitlistSheet, type WaitlistTarget } from '@/features/booking/WaitlistSheet'
import {
  defaultTime,
  GOV_CHIPS,
  TIME_CHIPS,
  TYPE_CHIPS,
  useClubsSearch,
  type ClubCard,
  type SearchFilters,
} from '@/features/clubs/api'
import { useUsual } from '@/features/play/api'
import { cn } from '@/lib/cn'
import { listItemMotion } from '@/lib/motion'
import { parseBhd, formatBhd } from '@/lib/money'
import { addDays, bahrainYmd, dayTile, hhmm } from '@/lib/time'
import { CourtBand } from './CourtBand'
import { FreeNow } from './FreeNow'
import { Heatmap } from './Heatmap'
import { YourUsual } from './YourUsual'

function greeting(now: Date = new Date()): string {
  const h = Number(
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Bahrain', hour: '2-digit', hourCycle: 'h23' }).format(
      now,
    ),
  )
  return h < 12 ? 'Sabah al-khair' : "Masa' al-khair"
}

const filterChip = (on: boolean, tone: 'deep' | 'court') =>
  cn(
    'flex-none rounded-control border px-[14px] py-[9px] text-[13px] whitespace-nowrap',
    on
      ? tone === 'deep'
        ? 'border-ink bg-court-deep font-semibold text-white'
        : 'border-court bg-court font-semibold text-white'
      : 'border-border bg-surface font-medium text-ink',
  )

function useFilters(): [SearchFilters, (patch: Partial<SearchFilters>) => void] {
  const [p, setP] = useSearchParams()
  const today = bahrainYmd()
  const f: SearchFilters = {
    date: p.get('date') ?? today,
    time: p.get('time') ?? defaultTime(),
    gov: p.get('gov') ?? 'All',
    type: p.get('type') ?? 'Any',
    q: p.get('q') ?? '',
  }
  const set = (patch: Partial<SearchFilters>) =>
    setP(
      (cur) => {
        const n = new URLSearchParams(cur)
        const merged = { ...f, ...patch }
        for (const [k, v] of Object.entries(merged)) {
          const dflt = k === 'gov' ? 'All' : k === 'type' ? 'Any' : ''
          if (!v || v === dflt) n.delete(k)
          else n.set(k, v)
        }
        return n
      },
      { replace: true },
    )
  return [f, set]
}

function useNextGame(enabled: boolean) {
  return useQuery({
    queryKey: ['bookings', 'upcoming', 'next'],
    queryFn: ({ signal }) =>
      api<BookingPage>('/bookings', { signal, query: { scope: 'upcoming', limit: 10 } }),
    enabled,
  })
}

/** Longest the page waits for the player's own modules before drawing anyway (a slow or retried request). */
const HOLD_MS = 2500

/**
 * True once everything that decides the court band's height is known: the session (greeting, verify banner)
 * and, for a player, the next game and "Your usual". Until then the page draws nothing, so the band and
 * everything below it appear once, at their final place, instead of being pushed down as each module arrives
 * (CLS, NFR01). The free-now carousel and the heatmap hold their own space while they load.
 */
function useBandSettled(): boolean {
  const { user, status } = useAuth()
  const player = user?.role === 'player'
  const next = useNextGame(player)
  const usual = useUsual(player)
  const settled = status !== 'loading' && (!player || (!next.isPending && !usual.isPending))
  const [timedOut, setTimedOut] = useState(false)
  // once drawn, the page stays drawn (a later sign-in must not blank it while the new modules load)
  const [shown, setShown] = useState(false)
  if ((settled || timedOut) && !shown) setShown(true)
  useEffect(() => {
    if (settled) return
    const t = window.setTimeout(() => setTimedOut(true), HOLD_MS)
    return () => window.clearTimeout(t)
  }, [settled])
  return shown || settled || timedOut
}

function NextGame() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const next = useNextGame(user?.role === 'player')
  // "upcoming" also lists cancelled games (My bookings shows them with a chip); the next game is a confirmed one
  const b = next.data?.items.find((x) => x.status === 'confirmed')
  if (!b) return null
  return (
    <button
      type="button"
      onClick={() => navigate(`/bookings?open=${b.id}`, { state: { t: 'fwd' } })}
      className="flex max-w-[420px] min-w-[260px] flex-1 items-center gap-3.5 rounded-card bg-surface px-[18px] py-3.5 text-left text-ink"
    >
      <span aria-hidden="true" className="size-2.5 flex-none rounded-full bg-lime" />
      <span className="min-w-0 flex-1">
        <span className="eyebrow block opacity-70">Next game</span>
        <span className="mt-0.5 block text-[15px] font-semibold">
          {b.whenLabel} · {b.club.name}
        </span>
      </span>
      <span aria-hidden="true" className="text-sm font-semibold">
        →
      </span>
    </button>
  )
}

function VerifyBanner() {
  const { user } = useAuth()
  const toast = useToast()
  const [hidden, setHidden] = useState(false)
  const resend = useMutation({
    mutationFn: () => api<void>('/auth/verify-email/resend', { method: 'POST' }),
    onSuccess: () => toast('Verification email sent. Check your inbox.'),
    onError: (e: ApiError) => toast(e.message),
  })
  if (!user || user.role !== 'player' || user.emailVerified || hidden) return null
  return (
    <Notice tone="lime" className="flex flex-wrap items-center gap-x-3 gap-y-1 !text-ink">
      <span className="flex-1">Verify your email to book.</span>
      <button type="button" className="min-h-11 font-semibold text-court" onClick={() => resend.mutate()}>
        Resend link
      </button>
      <button
        type="button"
        aria-label="Dismiss"
        className="min-h-11 min-w-11 text-muted"
        onClick={() => setHidden(true)}
      >
        ✕
      </button>
    </Notice>
  )
}

function ClubResult({
  c,
  i,
  date,
  time,
  onWait,
}: {
  c: ClubCard
  i: number
  date: string
  time: string
  onWait: (c: ClubCard) => void
}) {
  const navigate = useNavigate()
  const reduced = useReducedMotionConfig() ?? false
  const ref = useRef<HTMLElement>(null)
  const fine = typeof window !== 'undefined' && window.matchMedia?.('(pointer: fine)').matches
  const tilt = (e: PointerEvent) => {
    const el = ref.current
    if (!el || reduced || !fine) return
    const b = el.getBoundingClientRect()
    const x = (e.clientX - b.left) / b.width - 0.5
    const y = (e.clientY - b.top) / b.height - 0.5
    el.style.transform = `rotateY(${x * 10}deg) rotateX(${-y * 10}deg) translateZ(8px)`
  }
  const untilt = () => {
    if (ref.current) ref.current.style.transform = ''
  }
  const open = (slot?: string) =>
    navigate(`/clubs/${c.slug}?date=${date}${slot ? `&slot=${encodeURIComponent(slot)}` : ''}`, {
      state: { t: 'fwd' },
    })
  const m = c.matchedSlot
  const full = m.freeCourts === 0
  const nearestBits: string[] = []
  if (c.nearest?.sameClub) nearestBits.push(`${hhmm(c.nearest.sameClub)} here`)
  if (c.nearest?.otherClub)
    nearestBits.push(`${hhmm(c.nearest.otherClub.start)} at ${c.nearest.otherClub.name}`)
  const anim = listItemMotion(i, reduced)
  return (
    <motion.article
      ref={ref}
      {...anim}
      onPointerMove={tilt}
      onPointerLeave={untilt}
      aria-labelledby={`club-${c.id}`}
      className="flex flex-col overflow-hidden rounded-card border border-border bg-surface shadow-card transition-transform duration-[250ms] ease-out [transform-style:preserve-3d]"
    >
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        onClick={() => open()}
        className="relative flex h-[132px] items-end justify-between p-3"
        style={
          c.photo
            ? {
                backgroundImage: `url(${c.photo.url})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
              }
            : {
                background:
                  'repeating-linear-gradient(135deg, var(--color-fill) 0 10px, var(--color-stripe) 10px 20px)',
              }
        }
      >
        <span className="rounded-control bg-surface px-2.5 py-[5px] text-xs font-semibold">{c.type}</span>
        <span className="rounded-control bg-court-deep px-2.5 py-[5px] text-xs font-bold text-white">
          ★ {c.rating?.toFixed(1) ?? 'New'}
        </span>
      </button>
      <div className="flex flex-1 flex-col gap-2.5 p-4">
        <div>
          <h3 id={`club-${c.id}`} className="t-section m-0">
            <Link to={`/clubs/${c.slug}?date=${date}`} state={{ t: 'fwd' }} className="hover:underline">
              {c.name}
            </Link>
          </h3>
          <div className="mt-0.5 text-[13px] font-medium text-muted">
            {c.area} · {c.governorate} · from {formatBhd(parseBhd(c.fromPrice))}
          </div>
        </div>
        {!full ? (
          <div className="flex items-center gap-1.5 text-[13px] font-semibold text-court">
            <span aria-hidden="true" className="size-[7px] rounded-full bg-court" />
            {m.freeCourts} court{m.freeCourts === 1 ? '' : 's'} free at {hhmm(m.start)}
            {m.hot && (
              <span className="ml-1 rounded-control bg-lime px-1.5 py-0.5 text-[11px] font-bold text-ink">
                Hot
              </span>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-1 rounded-control bg-neutral-tint px-3 py-2.5">
            <div className="text-[13px] font-bold text-court">Full at {hhmm(m.start)}</div>
            {nearestBits.length > 0 && (
              <div className="text-xs font-medium">Nearest: {nearestBits.join(' · or ')}</div>
            )}
          </div>
        )}
        <div className="mt-auto flex flex-wrap gap-1.5">
          {c.quickTimes.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => open(t)}
              aria-label={`${hhmm(t)} at ${c.name}`}
              className="rounded-control bg-court-tint px-3 py-2 text-[13px] font-semibold whitespace-nowrap text-court"
            >
              {hhmm(t)}
            </button>
          ))}
          {full && (
            <button
              type="button"
              onClick={() => onWait(c)}
              className="rounded-control border border-lime bg-surface px-3 py-[7px] text-[13px] font-semibold text-court"
            >
              Join waitlist
            </button>
          )}
        </div>
      </div>
      <span className="sr-only">{time}</span>
    </motion.article>
  )
}

/**
 * 1d Find a court: filters live in the URL (shareable, reload-safe). Layout from Play tab design update: a blue
 * court band (header, free-now carousel, your usual) with the net on its edge, then filters, the at-a-glance
 * heatmap and the results.
 */
export default function Play() {
  usePageTitle('Find a court')
  const { user } = useAuth()
  const [f, set] = useFilters()
  const [q, setQ] = useState(f.q)
  const [wait, setWait] = useState<WaitlistTarget | null>(null)
  const search = useClubsSearch(f)
  const timeRow = useRef<HTMLDivElement>(null)
  const days = Array.from({ length: 7 }, (_, i) => addDays(bahrainYmd(), i))

  useEffect(() => {
    const t = window.setTimeout(() => {
      if (q !== f.q) set({ q })
    }, 300)
    return () => window.clearTimeout(t)
  }, [q]) // eslint-disable-line react-hooks/exhaustive-deps

  const settled = useBandSettled()

  useEffect(() => {
    const el = timeRow.current?.querySelector<HTMLElement>('[aria-pressed="true"]')
    el?.scrollIntoView?.({ block: 'nearest', inline: 'center' })
  }, [f.time, settled])

  const data = search.data
  const firstName = user?.name.split(' ')[0]
  if (!settled) return null

  return (
    <div className="flex flex-col">
      <CourtBand>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            {user && (
              <div className="text-sm font-medium text-on-court">
                {greeting()}, {firstName}
              </div>
            )}
            <h1 className="t-h1 m-0 text-white">Find a court</h1>
          </div>
          <NextGame />
        </div>
        <FreeNow date={f.date} time={f.time} />
        <YourUsual />
      </CourtBand>
      {/* room for the net: it hangs 38 px below the band and must never cover the filters */}
      <div aria-hidden="true" className="h-11" />
      <div className="page flex flex-col gap-[18px] !pt-0" style={{ maxWidth: 1160 }}>
        <VerifyBanner />

        <section
          aria-label="Filters"
          className="flex flex-col gap-3.5 rounded-card border border-border bg-surface p-[18px] shadow-card"
        >
          <label className="sr-only" htmlFor="club-search">
            Search clubs or areas
          </label>
          <input
            id="club-search"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search club or area, e.g. Saar"
            className="min-h-11 w-full rounded-control border border-border-strong bg-bg px-4 py-[13px] text-[15px] font-medium"
          />
          <div role="group" aria-label="Date" className="flex gap-2 overflow-x-auto pb-0.5">
            {days.map((d) => {
              const [day, num] = dayTile(d)
              const on = d === f.date
              return (
                <button
                  key={d}
                  type="button"
                  aria-pressed={on}
                  onClick={() => set({ date: d })}
                  className={cn(
                    'flex w-[58px] flex-none flex-col items-center gap-0.5 rounded-control border py-[9px]',
                    on ? 'border-ink bg-court-deep text-white' : 'border-border bg-surface',
                  )}
                >
                  <span className={cn('text-[11px] font-medium', on ? 'opacity-80' : 'text-muted')}>
                    {day}
                  </span>{' '}
                  {/* the space between the flex items isn't drawn; it makes the name "Mon 16", not "Mon16" */}
                  <span className="text-lg font-bold">{num}</span>
                </button>
              )
            })}
          </div>
          <div
            ref={timeRow}
            role="group"
            aria-label="Time"
            className="flex items-center gap-2 overflow-x-auto pb-0.5"
          >
            <span className="eyebrow w-12 flex-none text-muted" aria-hidden="true">
              Time
            </span>
            {TIME_CHIPS.map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={t === f.time}
                onClick={() => set({ time: t })}
                className={filterChip(t === f.time, 'deep')}
              >
                {t}
              </button>
            ))}
          </div>
          <div
            role="group"
            aria-label="Where and court type"
            className="flex items-center gap-2 overflow-x-auto pb-0.5"
          >
            <span className="eyebrow w-12 flex-none text-muted" aria-hidden="true">
              Where
            </span>
            {GOV_CHIPS.map((g) => (
              <button
                key={g}
                type="button"
                aria-pressed={g === f.gov}
                onClick={() => set({ gov: g })}
                className={filterChip(g === f.gov, 'court')}
              >
                {g}
              </button>
            ))}
            <span aria-hidden="true" className="h-[22px] w-px flex-none bg-border" />
            {TYPE_CHIPS.map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={t === f.type}
                onClick={() => set({ type: t })}
                className={filterChip(t === f.type, 'court')}
              >
                {t}
              </button>
            ))}
          </div>
        </section>

        <Heatmap date={f.date} time={f.time} onPickTime={(time) => set({ time })} />

        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="t-section m-0" aria-live="polite">
            {data
              ? `${data.summary.clubs} club${data.summary.clubs === 1 ? '' : 's'} · ${data.summary.freeCourts} court${data.summary.freeCourts === 1 ? '' : 's'} free at ${data.summary.time}`
              : 'Finding courts…'}
          </h2>
          <div className="text-[13px] font-medium text-muted">
            90-minute slots · Bahrain time · pay by card or at the club
          </div>
        </div>

        {search.isError && !data && (
          <Notice tone="danger" className="flex items-center gap-3">
            <span className="flex-1">{(search.error as ApiError).message}</span>
            <Button size="sm" variant="ghost" onClick={() => void search.refetch()}>
              Retry
            </Button>
          </Notice>
        )}
        {data && data.items.length === 0 && (
          <div className="rounded-card bg-lime-tint p-[22px] text-[15px] font-medium">
            {f.gov === 'All' && f.type === 'Any' && !f.q
              ? `No club is open at ${f.time} that day. Try a later time.`
              : 'No clubs match that. Try “All” governorates or clear the search.'}
          </div>
        )}
        <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-4 [perspective:1200px]">
          {!data &&
            search.isPending &&
            [0, 1, 2, 3].map((i) => (
              <div key={i} className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4">
                <Skeleton height={132} />
                <Skeleton height={20} className="w-2/3" />
                <Skeleton height={14} className="w-1/2" />
              </div>
            ))}
          {data?.items.map((c, i) => (
            <ClubResult
              key={c.id}
              c={c}
              i={i}
              date={f.date}
              time={f.time}
              onWait={(club) =>
                setWait({
                  clubId: club.id,
                  clubName: club.name,
                  slotStart: club.matchedSlot.start,
                  courtId: null,
                })
              }
            />
          ))}
        </div>
        <WaitlistSheet target={wait} onClose={() => setWait(null)} />
      </div>
    </div>
  )
}
