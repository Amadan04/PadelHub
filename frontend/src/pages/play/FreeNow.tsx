import { m as motion, useReducedMotionConfig } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { useClubsSearch, type SearchFilters } from '@/features/clubs/api'
import { listItemMotion } from '@/lib/motion'
import { formatBhd, parseBhd } from '@/lib/money'
import { bahrainYmd, dayLabel } from '@/lib/time'

const STRIPES = 'repeating-linear-gradient(135deg, var(--color-fill) 0 10px, var(--color-stripe) 10px 20px)'
const ROW =
  '-mx-[clamp(16px,3cqw,40px)] m-0 flex list-none gap-2.5 overflow-x-auto px-[clamp(16px,3cqw,40px)] pt-0 pb-1'
const CARD =
  'flex w-[208px] flex-col overflow-hidden rounded-card bg-surface text-left text-ink shadow-[0_14px_30px_-14px_rgb(13_27_46/0.35)]'

/** Same size as loaded cards, so the band doesn't grow (and push the filters down) when the clubs arrive. */
function PlaceholderCards() {
  return (
    <ul aria-hidden="true" className={ROW} data-testid="free-now-loading">
      {[0, 1, 2, 3].map((i) => (
        <li key={i} className="flex-none">
          <span className={`${CARD} opacity-60`}>
            <span className="h-24" style={{ background: STRIPES }} />
            <span className="invisible flex flex-col gap-[3px] px-3 pt-2.5 pb-3">
              <span className="text-[15px] font-extrabold">–</span>
              <span className="text-xs font-medium">–</span>
            </span>
          </span>
        </li>
      ))}
    </ul>
  )
}

/**
 * Shown instead of the cards when no club has a free court (late at night, a full evening) or the search failed.
 * Same size as a card, so the band keeps the height it had while loading and nothing below it moves (CLS).
 */
function NoneFree({ failed }: { failed: boolean }) {
  return (
    <div className={ROW} data-testid="free-now-empty">
      <p className={`${CARD} m-0 flex-none`}>
        <span className="h-24 opacity-60" style={{ background: STRIPES }} />
        <span className="flex flex-col gap-[3px] px-3 pt-2.5 pb-3">
          <span className="truncate text-[15px] font-extrabold">
            {failed ? 'Couldn’t load' : 'No court free'}
          </span>
          <span className="truncate text-xs font-medium text-muted">
            {failed ? 'Try again in a moment' : 'Try a later time or day'}
          </span>
        </span>
      </p>
    </div>
  )
}

/**
 * "Free at {time} · right now" (design_update_play_tab §1.2): clubs with at least one free court at the chosen
 * date and time, most free courts first. Ignores the area/type/search filters on purpose: it is the island-wide
 * view. Tapping a card opens the club with that time picked. While loading it holds the cards' space, and with no
 * free court it keeps that space with one "No court free" card, so the band's height never changes after the
 * first paint. The card's accessible name is its visible text ("4 free Saar Padel Club Saar · from …", WCAG 2.5.3).
 */
export function FreeNow({ date, time }: Pick<SearchFilters, 'date' | 'time'>) {
  const navigate = useNavigate()
  const reduced = useReducedMotionConfig() ?? false
  const search = useClubsSearch({ date, time, gov: 'All', type: 'Any', q: '' })
  const clubs = (search.data?.items ?? [])
    .filter((c) => c.matchedSlot.freeCourts > 0)
    .sort((a, b) => b.matchedSlot.freeCourts - a.matchedSlot.freeCourts)
  const loading = search.isPending
  const when = date === bahrainYmd() ? 'right now' : dayLabel(date)
  return (
    <section aria-labelledby="free-now-h" className="flex flex-col gap-2.5">
      <h2 id="free-now-h" className="eyebrow m-0 text-white">
        Free at {search.data?.summary.time ?? time} · {when}
      </h2>
      {loading ? (
        <PlaceholderCards />
      ) : !clubs.length ? (
        <NoneFree failed={!search.data} />
      ) : (
        <ul className={ROW}>
          {clubs.map((c, i) => (
            <motion.li key={c.id} {...listItemMotion(i, reduced)} className="flex-none">
              <button
                type="button"
                onClick={() =>
                  navigate(`/clubs/${c.slug}?date=${date}&slot=${encodeURIComponent(c.matchedSlot.start)}`, {
                    state: { t: 'fwd' },
                  })
                }
                className={CARD}
              >
                <span
                  className="relative flex h-24 items-end p-2"
                  style={
                    c.photo
                      ? {
                          backgroundImage: `url(${c.photo.url})`,
                          backgroundSize: 'cover',
                          backgroundPosition: 'center',
                        }
                      : { background: STRIPES }
                  }
                >
                  <span className="rounded-cell bg-lime px-2 py-1 text-xs font-extrabold whitespace-nowrap text-ink">
                    {c.matchedSlot.freeCourts} free
                  </span>
                </span>
                <span className="flex flex-col gap-[3px] px-3 pt-2.5 pb-3">
                  <span className="truncate text-[15px] font-extrabold">{c.name}</span>
                  <span className="text-xs font-medium whitespace-nowrap text-muted">
                    {c.area} · from {formatBhd(parseBhd(c.fromPrice))}
                  </span>
                </span>
              </button>
            </motion.li>
          ))}
        </ul>
      )}
    </section>
  )
}
