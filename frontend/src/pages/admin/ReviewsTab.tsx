import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import type { ApiError } from '@/api/client'
import { Button, Notice, Skeleton, Stars } from '@/components/ui'
import { StaggerItem } from '@/components/ui/Stagger'
import { useToast } from '@/components/ui/toast-context'
import { adminActions, useReportedReviews, type ReportedReview } from '@/features/admin/api'
import { LoadMore } from './LoadMore'

function ReviewCard({ r }: { r: ReportedReview }) {
  const qc = useQueryClient()
  const toast = useToast()
  const hidden = r.topReason === 'offensive'
  const [show, setShow] = useState(!hidden)
  const done = () => void qc.invalidateQueries({ queryKey: ['admin'] })
  const remove = useMutation({
    mutationFn: () => adminActions.removeReview(r.id),
    onSuccess: () => {
      toast(`Review removed. ${r.author} has been told.`)
      done()
    },
  })
  const keep = useMutation({
    mutationFn: () => adminActions.keepReview(r.id),
    onSuccess: () => {
      toast('Review kept. Reports cleared.')
      done()
    },
  })
  const err = (remove.error ?? keep.error) as ApiError | null
  const busy = remove.isPending || keep.isPending
  return (
    <article
      aria-label={`Review of ${r.club.name} by ${r.author}`}
      className="flex flex-col gap-2.5 rounded-card border border-border bg-surface p-[18px]"
    >
      <div className="flex flex-wrap justify-between gap-2">
        <span className="rounded-control bg-neutral-tint px-2.5 py-1 text-[11px] font-bold whitespace-nowrap text-danger">
          Reported · {r.topReasonLabel}
        </span>
        <span className="text-xs font-medium text-muted">
          {r.club.name} · {r.reportCount} report{r.reportCount === 1 ? '' : 's'}
        </span>
      </div>
      <Stars value={r.rating} className="text-sm font-bold" />
      {show ? (
        <p className="m-0 text-[15px] leading-normal font-medium">
          “{r.comment || 'No comment, rating only.'}”
        </p>
      ) : (
        <button
          type="button"
          className="self-start text-sm font-semibold text-court underline-offset-4 hover:underline"
          onClick={() => setShow(true)}
        >
          Show comment (reported as offensive)
        </button>
      )}
      <p className="m-0 text-xs font-medium text-muted">By {r.author}</p>
      {r.notes.length > 0 && (
        <ul className="m-0 list-disc pl-5 text-xs font-medium text-muted">
          {r.notes.map((n, i) => (
            <li key={i}>{n}</li>
          ))}
        </ul>
      )}
      {err && (
        <Notice tone="danger" role="alert">
          {err.message}
        </Notice>
      )}
      <div className="flex gap-2">
        <Button variant="danger" loading={remove.isPending} disabled={busy} onClick={() => remove.mutate()}>
          Remove review
        </Button>
        <Button variant="ghost" loading={keep.isPending} disabled={busy} onClick={() => keep.mutate()}>
          Keep
        </Button>
      </div>
    </article>
  )
}

/** Reported reviews (BR-83): remove (rating recalculated, author told) or keep (reports cleared). */
export function ReviewsTab() {
  const q = useReportedReviews()
  const items = q.data?.pages.flatMap((p) => p.items) ?? []
  return (
    <section aria-label="Reported reviews" className="flex flex-col gap-3.5">
      {q.isPending && <Skeleton height={200} />}
      {q.isError && <Notice tone="danger">{(q.error as ApiError).message}</Notice>}
      {q.isSuccess && items.length === 0 && (
        <div className="rounded-card bg-court-tint p-[22px] text-[15px] font-semibold text-court">
          No reported reviews.
        </div>
      )}
      {items.map((r, i) => (
        <StaggerItem key={r.id} i={i}>
          <ReviewCard r={r} />
        </StaggerItem>
      ))}
      <LoadMore q={q} />
    </section>
  )
}
