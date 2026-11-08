import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { ApiError } from '@/api/client'
import { Button, ChipButton, EmptyState, Field, Notice, Skeleton, TextArea } from '@/components/ui'
import { StaggerItem } from '@/components/ui/Stagger'
import { Sheet } from '@/components/ui/Sheet'
import { useToast } from '@/components/ui/toast-context'
import {
  adminActions,
  REJECT_REASONS,
  useAdminClubs,
  type AdminClub,
  type ClubStatus,
} from '@/features/admin/api'
import { cn } from '@/lib/cn'
import { dayLabel, bahrainYmd, hhmm } from '@/lib/time'
import { LoadMore } from './LoadMore'

const FILTERS: Array<{ value: ClubStatus; label: string }> = [
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'suspended', label: 'Suspended' },
  { value: 'rejected', label: 'Rejected' },
]

const BADGE: Record<ClubStatus, [string, string]> = {
  pending: ['Pending approval', 'bg-lime-tint text-ink'],
  approved: ['Live', 'bg-court-tint text-court'],
  suspended: ['Suspended', 'bg-neutral-tint text-danger'],
  rejected: ['Changes requested', 'bg-neutral-tint text-danger'],
}

function when(iso: string): string {
  return `${dayLabel(bahrainYmd(iso)).replace(/, .*$/, '')} ${hhmm(iso)}`
}

function Check({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span
      className={cn(
        'rounded-control px-2.5 py-[5px] text-xs font-semibold whitespace-nowrap',
        ok ? 'bg-court-tint text-court' : 'bg-neutral-tint text-danger',
      )}
    >
      {label} {ok ? '✓' : '✗'}
      <span className="sr-only">{ok ? ' present' : ' missing'}</span>
    </span>
  )
}

function useClubAction() {
  const qc = useQueryClient()
  return () => {
    void qc.invalidateQueries({ queryKey: ['admin'] })
    void qc.invalidateQueries({ queryKey: ['clubs'] })
  }
}

function RejectSheet({ club, onClose }: { club: AdminClub | null; onClose: () => void }) {
  const toast = useToast()
  const refresh = useClubAction()
  const [reason, setReason] = useState<string | null>(null)
  const [note, setNote] = useState('')
  const m = useMutation({
    mutationFn: () => adminActions.reject(club!.id, reason!, note.trim()),
    onSuccess: () => {
      toast(`${club!.name} was sent back. ${club!.manager?.name ?? 'The manager'} has been told why.`)
      refresh()
      onClose()
    },
  })
  const needsNote = reason === 'other' && !note.trim()
  return (
    <Sheet
      open={club !== null}
      onOpenChange={(o) => !o && !m.isPending && onClose()}
      title={club ? `Reject ${club.name}?` : ''}
      description="The manager gets the reason and can fix and resubmit."
    >
      <div className="flex flex-col gap-3">
        <div role="radiogroup" aria-label="Reason" className="flex flex-col gap-2">
          {REJECT_REASONS.map((r) => {
            const on = reason === r.code
            return (
              <button
                key={r.code}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setReason(r.code)}
                className={cn(
                  'rounded-control px-3.5 py-[13px] text-left text-sm',
                  on
                    ? 'border-[1.5px] border-danger bg-neutral-tint font-semibold text-danger'
                    : 'border border-border bg-bg font-medium',
                )}
              >
                {r.label}
              </button>
            )
          })}
        </div>
        {reason && (
          <TextArea
            label={reason === 'other' ? 'Note (required)' : 'Note (optional)'}
            value={note}
            maxLength={300}
            rows={2}
            onChange={(e) => setNote(e.target.value)}
          />
        )}
        {m.error && (
          <Notice tone="danger" role="alert">
            {(m.error as ApiError).message}
          </Notice>
        )}
        <Button
          size="lg"
          variant="danger"
          disabled={!reason || needsNote}
          loading={m.isPending}
          onClick={() => m.mutate()}
        >
          Reject with reason
        </Button>
      </div>
    </Sheet>
  )
}

function SuspendSheet({ club, onClose }: { club: AdminClub | null; onClose: () => void }) {
  const toast = useToast()
  const refresh = useClubAction()
  const [reason, setReason] = useState('')
  const m = useMutation({
    mutationFn: () => adminActions.suspend(club!.id, reason.trim()),
    onSuccess: () => {
      toast(`${club!.name} is suspended and hidden from players.`)
      refresh()
      onClose()
    },
  })
  return (
    <Sheet
      open={club !== null}
      onOpenChange={(o) => !o && !m.isPending && onClose()}
      title={club ? `Suspend ${club.name}?` : ''}
      description="Players can't find or book it. Existing bookings stay; cancel them separately if needed."
    >
      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault()
          if (reason.trim().length >= 2) m.mutate()
        }}
      >
        <Field
          label="Reason (sent to the manager)"
          value={reason}
          maxLength={200}
          onChange={(e) => setReason(e.target.value)}
        />
        {m.error && (
          <Notice tone="danger" role="alert">
            {(m.error as ApiError).message}
          </Notice>
        )}
        <Button
          type="submit"
          size="lg"
          variant="danger"
          disabled={reason.trim().length < 2}
          loading={m.isPending}
        >
          Suspend club
        </Button>
      </form>
    </Sheet>
  )
}

function ClubCard({ c, onReject, onSuspend }: { c: AdminClub; onReject: () => void; onSuspend: () => void }) {
  const toast = useToast()
  const refresh = useClubAction()
  const approve = useMutation({
    mutationFn: () => adminActions.approve(c.id),
    onSuccess: () => {
      toast(`${c.name} is live. ${c.manager?.name ?? 'The manager'} has been notified.`)
      refresh()
    },
  })
  const reinstate = useMutation({
    mutationFn: () => adminActions.reinstate(c.id),
    onSuccess: () => {
      toast(`${c.name} is live again.`)
      refresh()
    },
  })
  const [label, tone] = BADGE[c.status]
  const err = (approve.error ?? reinstate.error) as ApiError | null
  return (
    <article
      aria-labelledby={`club-${c.id}`}
      className="flex flex-col gap-3 rounded-card border border-border bg-surface p-[18px] shadow-card"
    >
      <div className="flex justify-between gap-2">
        <span className={cn('rounded-control px-2.5 py-1 text-[11px] font-bold whitespace-nowrap', tone)}>
          {label}
        </span>
        <span className="text-xs font-medium text-muted">{when(c.submittedAt)}</span>
      </div>
      <div>
        <h2 id={`club-${c.id}`} className="t-admin-card m-0">
          {c.name}
        </h2>
        <div className="mt-0.5 text-[13px] font-medium text-muted">
          {c.governorate} · {c.courts} court{c.courts === 1 ? '' : 's'} · manager {c.manager?.name ?? 'none'}
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5">
        <Check ok={c.checks.crDocument} label="CR document" />
        <Check ok={c.checks.phoneVerified} label="Phone verified" />
      </div>
      {c.status === 'rejected' && c.rejection && (
        <p className="m-0 text-[13px] font-medium text-muted">
          Sent back:{' '}
          {REJECT_REASONS.find((r) => r.code === c.rejection!.reasonCode)?.label ?? c.rejection.reasonCode}
          {c.rejection.note ? `. ${c.rejection.note}` : ''}. Waiting for the manager to resubmit.
        </p>
      )}
      {err && (
        <Notice tone="danger" role="alert">
          {err.message}
        </Notice>
      )}
      {c.status === 'pending' && (
        <div className="flex gap-2">
          <Button
            variant="secondary"
            className="flex-1"
            loading={approve.isPending}
            onClick={() => approve.mutate()}
          >
            Approve
          </Button>
          <Button
            variant="ghost"
            className="flex-1 text-danger"
            onClick={onReject}
            disabled={approve.isPending}
          >
            Reject
          </Button>
        </div>
      )}
      {c.status === 'approved' && (
        <Button variant="ghost" className="self-start text-danger" onClick={onSuspend}>
          Suspend
        </Button>
      )}
      {c.status === 'suspended' && (
        <Button
          variant="secondary"
          className="self-start"
          loading={reinstate.isPending}
          onClick={() => reinstate.mutate()}
        >
          Reinstate
        </Button>
      )}
    </article>
  )
}

/** Pending clubs (BR-90, BR-100): approve, reject with reason, suspend/reinstate. */
export function ClubsTab() {
  const [params, setParams] = useSearchParams()
  const status = (params.get('status') as ClubStatus | null) ?? 'pending'
  const q = useAdminClubs(status)
  const items = q.data?.pages.flatMap((p) => p.items) ?? []
  const [rejecting, setRejecting] = useState<AdminClub | null>(null)
  const [suspending, setSuspending] = useState<AdminClub | null>(null)
  return (
    <section aria-label="Clubs" className="flex flex-col gap-4">
      <div role="group" aria-label="Club status" className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <ChipButton
            key={f.value}
            tone={status === f.value ? 'selected-ink' : 'neutral'}
            pressed={status === f.value}
            onClick={() => setParams(f.value === 'pending' ? {} : { status: f.value }, { replace: true })}
          >
            {f.label}
          </ChipButton>
        ))}
      </div>
      {q.isPending && <Skeleton height={220} />}
      {q.isError && <Notice tone="danger">{(q.error as ApiError).message}</Notice>}
      {q.isSuccess &&
        items.length === 0 &&
        (status === 'pending' ? (
          <div className="rounded-card bg-court-tint p-[22px] text-[15px] font-semibold text-court">
            All caught up. No clubs waiting for approval.
          </div>
        ) : (
          <EmptyState title={`No ${FILTERS.find((f) => f.value === status)!.label.toLowerCase()} clubs.`} />
        ))}
      <div
        className="grid gap-3.5"
        style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 320px), 1fr))' }}
      >
        {items.map((c, i) => (
          <StaggerItem key={c.id} i={i} className="flex *:flex-1">
            <ClubCard c={c} onReject={() => setRejecting(c)} onSuspend={() => setSuspending(c)} />
          </StaggerItem>
        ))}
      </div>
      <LoadMore q={q} />
      {rejecting && <RejectSheet club={rejecting} onClose={() => setRejecting(null)} />}
      {suspending && <SuspendSheet club={suspending} onClose={() => setSuspending(null)} />}
    </section>
  )
}
