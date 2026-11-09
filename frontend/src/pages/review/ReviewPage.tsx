import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api, type ApiError } from '@/api/client'
import { qk } from '@/api/keys'
import { usePageTitle } from '@/app/usePageTitle'
import { Button, Notice, Skeleton, StarInput, TextArea } from '@/components/ui'
import { Sheet } from '@/components/ui/Sheet'
import { useToast } from '@/components/ui/toast-context'
import { STAR_WORDS } from '@/lib/stars'

interface ReviewStatus {
  eligible: boolean
  reason: 'not_a_player' | 'not_completed' | 'too_late' | 'already_reviewed' | null
  review: { id: string; rating: number; comment: string } | null
  club: { name: string; slug: string; rating: number | null; count: number }
  booking: { id: string; courtNumber: number | null; dayLabel: string; timeLabel: string }
}
interface Saved {
  review?: { id: string; rating: number; comment: string }
  club: { name: string; rating: number | null; count: number }
}

const REASON: Record<string, string> = {
  not_a_player: 'Only players on this booking can review it.',
  not_completed: 'You can review once the game is completed.',
  too_late: 'Reviews close 30 days after the game.',
}

/** 1j Review: stars (radio group), word label, comment with counter; edit prefills and adds Delete. */
export default function ReviewPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const toast = useToast()
  const q = useQuery({
    queryKey: ['booking-review', id],
    queryFn: ({ signal }) => api<ReviewStatus>(`/bookings/${id}/review`, { signal }),
  })
  const s = q.data
  usePageTitle(s ? `Review ${s.club.name}` : 'Review')
  const [stars, setStars] = useState(0)
  const [text, setText] = useState('')
  const [done, setDone] = useState<Saved | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const editing = s?.review ?? null

  useEffect(() => {
    if (editing) {
      setStars(editing.rating)
      setText(editing.comment)
    }
  }, [editing])

  const after = (r: Saved) => {
    void qc.invalidateQueries({ queryKey: qk.bookingsAll })
    void qc.invalidateQueries({ queryKey: ['reviews'] })
    if (s) void qc.invalidateQueries({ queryKey: qk.club(s.club.slug) })
    void qc.invalidateQueries({ queryKey: ['booking-review', id] })
    setDone(r)
  }
  const save = useMutation({
    mutationFn: () =>
      editing
        ? api<Saved>(`/reviews/${editing.id}`, { method: 'PATCH', body: { rating: stars, comment: text } })
        : api<Saved>(`/bookings/${id}/review`, {
            method: 'POST',
            body: { rating: stars, comment: text || null },
          }),
    onSuccess: after,
  })
  const del = useMutation({
    mutationFn: () => api<Saved>(`/reviews/${editing!.id}`, { method: 'DELETE' }),
    onSuccess: () => {
      setConfirmDelete(false)
      toast('Review deleted.')
      void qc.invalidateQueries({ queryKey: qk.bookingsAll })
      void qc.invalidateQueries({ queryKey: ['reviews'] })
      navigate('/bookings?tab=past', { replace: true, state: { t: 'back' } })
    },
  })

  return (
    <div className="page flex flex-col gap-[18px] !pt-4" style={{ maxWidth: 560 }}>
      <Link
        to="/bookings?tab=past"
        state={{ t: 'back' }}
        className="self-start py-1 text-sm font-semibold text-muted"
      >
        ← My bookings
      </Link>
      {q.isPending && <Skeleton height={300} />}
      {q.isError && (
        <>
          <h1 className="t-h1 m-0">Rate your game</h1>
          <Notice tone="danger">{(q.error as ApiError).message}</Notice>
        </>
      )}

      {s && done && (
        <>
          <div className="flex flex-col gap-2.5 rounded-card bg-court-deep p-7 text-white">
            <div
              className="text-[34px] leading-none text-lime"
              role="img"
              aria-label={`${stars} out of 5 stars`}
            >
              {'★★★★★'.slice(0, stars)}
              <span className="opacity-40">{'★★★★★'.slice(0, 5 - stars)}</span>
            </div>
            <h1 className="t-sheet m-0" tabIndex={-1} ref={(el) => el?.focus()}>
              Review posted.
            </h1>
            <p className="m-0 text-sm font-medium opacity-85">
              {done.club.name} is now rated {done.club.rating?.toFixed(2).replace(/0$/, '') ?? '–'}.
            </p>
          </div>
          <Button size="lg" onClick={() => navigate('/play', { state: { t: 'fwd' } })}>
            Find your next game
          </Button>
        </>
      )}

      {s && !done && (s.eligible || editing) && (
        <form
          className="flex flex-col gap-[18px]"
          onSubmit={(e) => {
            e.preventDefault()
            if (stars) save.mutate()
          }}
        >
          <div className="eyebrow text-muted">
            {s.booking.dayLabel} · Court {s.booking.courtNumber}
          </div>
          <h1 className="t-h1 m-0">How was {s.club.name}?</h1>
          <StarInput value={stars} onChange={setStars} label="Your rating" />
          <div className="min-h-5 text-[15px] font-semibold" aria-live="polite">
            {STAR_WORDS[stars]}
          </div>
          <div className="flex flex-col gap-1.5">
            <TextArea
              label="Your review (optional)"
              hideLabel
              maxLength={500}
              rows={5}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Courts, lighting, staff, coffee… anything the next player should know"
            />
            <div className="text-right text-xs font-medium text-muted" aria-live="polite">
              {text.length} / 500
            </div>
          </div>
          {save.error && (
            <Notice tone="danger" role="alert">
              {(save.error as ApiError).message}
            </Notice>
          )}
          {stars ? (
            <Button type="submit" size="lg" loading={save.isPending}>
              {editing ? 'Save review' : 'Post review'}
            </Button>
          ) : (
            <div className="rounded-control bg-fill px-[22px] py-4 text-center font-semibold text-muted">
              Pick a star rating
            </div>
          )}
          {editing && (
            <Button variant="danger-text" className="self-start" onClick={() => setConfirmDelete(true)}>
              Delete review
            </Button>
          )}
          <p className="m-0 text-xs font-medium text-muted">
            Only players with a completed booking can review, so ratings stay honest.
          </p>
        </form>
      )}

      {s && !done && !s.eligible && !editing && s.reason && (
        <>
          <h1 className="t-h1 m-0">Rate {s.club.name}</h1>
          <Notice tone="neutral">{REASON[s.reason]}</Notice>
        </>
      )}

      <Sheet
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Delete your review?"
        description="The club's rating is recalculated without it."
      >
        <div className="flex flex-col gap-2.5">
          <Button size="lg" variant="danger" loading={del.isPending} onClick={() => del.mutate()}>
            Delete review
          </Button>
          <Button size="lg" variant="ghost" onClick={() => setConfirmDelete(false)}>
            Keep it
          </Button>
        </div>
      </Sheet>
    </div>
  )
}
