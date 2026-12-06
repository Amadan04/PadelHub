import { m as motion, useReducedMotionConfig } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/auth/context'
import type { Invitee } from '@/features/booking/api'
import { useUsual } from '@/features/play/api'
import { listItemMotion } from '@/lib/motion'

function joinNames(names: string[]): string {
  if (names.length <= 1) return names.join('')
  return `${names.slice(0, -1).join(', ')} & ${names[names.length - 1]}`
}

/**
 * "Your usual" (Play tab design update §1.3, P-29): the player's most frequent completed game (same club,
 * weekday, time and crew, 3+ times). The button opens "Who's playing?" for the next free date with the crew
 * already invited. Hidden when there is no repeat pattern.
 */
export function YourUsual() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const reduced = useReducedMotionConfig() ?? false
  const usual = useUsual(user?.role === 'player').data
  if (!usual) return null
  const { club, next, crew } = usual
  const first = crew.map((p) => p.name.split(' ')[0] ?? p.name)
  const book = () => {
    if (next?.courtNumber != null) {
      const invite: Invitee[] = crew.map((p) => ({
        key: p.userId,
        userId: p.userId,
        name: p.name,
        initials: p.initials,
      }))
      navigate(
        `/clubs/${club.slug}/book?date=${next.date}&slot=${encodeURIComponent(next.slotStart)}&court=${next.courtNumber}`,
        { state: { t: 'fwd', invite } },
      )
    } else {
      const slot = next ? `&slot=${encodeURIComponent(next.slotStart)}` : ''
      navigate(`/clubs/${club.slug}?date=${next?.date ?? ''}${slot}`, { state: { t: 'fwd' } })
    }
  }
  return (
    <motion.section
      {...listItemMotion(1, reduced)}
      aria-labelledby="usual-h"
      className="relative flex flex-wrap items-center gap-3.5 overflow-hidden rounded-card bg-ink p-4 text-white"
    >
      <span aria-hidden="true" className="usual-ball" />
      <div className="relative flex min-w-[200px] flex-1 flex-col gap-1.5 pl-[52px]">
        <div className="eyebrow text-lime">Your usual</div>
        <h2
          id="usual-h"
          className="m-0 font-display text-[22px] leading-[1.05] font-extrabold uppercase [font-stretch:78%]"
        >
          {club.name} · {usual.weekday} {usual.time}
        </h2>
        <div className="flex items-center gap-2">
          <div className="flex" aria-hidden="true">
            {crew.map((p) => (
              <span
                key={p.userId}
                className="-mr-2 grid size-7 place-items-center rounded-full border-2 border-ink bg-court-deep text-[10px] font-bold"
              >
                {p.initials}
              </span>
            ))}
          </div>
          <div className="ml-2.5 text-[13px] font-medium text-on-ink">
            with {joinNames(first)} · {usual.games} games together
          </div>
        </div>
      </div>
      <button
        type="button"
        onClick={book}
        className="relative z-[1] rounded-control bg-lime px-[18px] py-[13px] text-sm font-extrabold whitespace-nowrap text-ink shadow-[0_0_0_3px_var(--color-ink)]"
      >
        {next ? `Book ${next.label}` : `Open ${club.name}`}
      </button>
    </motion.section>
  )
}
