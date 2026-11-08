import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { ApiError } from '@/api/client'
import { Field, Notice, Skeleton } from '@/components/ui'
import { Sheet } from '@/components/ui/Sheet'
import { inputClass } from '@/components/ui/styles'
import { useAudit, type AuditRow } from '@/features/admin/api'
import { bahrainYmd, dayLabel, hhmm } from '@/lib/time'
import { LoadMore } from './LoadMore'

const ACTIONS = ['club.', 'user.', 'booking.', 'review', 'court.', 'pricing.', 'payment', 'special']
const COLLECTIONS = ['clubs', 'users', 'bookings', 'courts', 'reviews', 'payments']
const STAMP = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Bahrain',
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})
const KEYS = ['actor', 'action', 'collection', 'from', 'to'] as const

function Json({ label, value }: { label: string; value: unknown }) {
  return (
    <div className="flex flex-col gap-1">
      <div className="text-xs font-semibold text-muted">{label}</div>
      <pre
        tabIndex={0}
        aria-label={label}
        className="m-0 max-h-[30vh] overflow-auto rounded-control bg-court-deep p-3 font-mono text-xs leading-relaxed whitespace-pre-wrap text-white"
      >
        {value ? JSON.stringify(value, null, 2) : '—'}
      </pre>
    </div>
  )
}

/** Audit log (BR-102): filters, rows in mono on court-deep, tap for redacted before/after. Infinite scroll. */
export function AuditTab() {
  const [params, setParams] = useSearchParams()
  const filters = Object.fromEntries(KEYS.map((k) => [k, params.get(k) || undefined]))
  const [actor, setActor] = useState(filters.actor ?? '')
  const q = useAudit(filters)
  const items = q.data?.pages.flatMap((p) => p.items) ?? []
  const [open, setOpen] = useState<AuditRow | null>(null)
  const set = (k: string, v: string) =>
    setParams(
      (p) => {
        const n = new URLSearchParams(p)
        if (v) n.set(k, v)
        else n.delete(k)
        return n
      },
      { replace: true },
    )

  return (
    <section aria-label="Audit log" className="flex flex-col gap-4">
      <form
        className="grid gap-3 desk:grid-cols-5"
        onSubmit={(e) => {
          e.preventDefault()
          set('actor', actor.trim())
        }}
      >
        <Field
          label="Actor"
          placeholder="Name or email"
          value={actor}
          onChange={(e) => setActor(e.target.value)}
          onBlur={() => set('actor', actor.trim())}
        />
        <label className="flex flex-col gap-1.5 text-[13px] font-semibold" htmlFor="audit-action">
          Action
          <select
            id="audit-action"
            value={filters.action ?? ''}
            onChange={(e) => set('action', e.target.value)}
            className={inputClass}
          >
            <option value="">Any</option>
            {ACTIONS.map((a) => (
              <option key={a} value={a}>
                {a.replace(/\.$/, '')}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-[13px] font-semibold" htmlFor="audit-collection">
          Collection
          <select
            id="audit-collection"
            value={filters.collection ?? ''}
            onChange={(e) => set('collection', e.target.value)}
            className={inputClass}
          >
            <option value="">Any</option>
            {COLLECTIONS.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <Field
          label="From"
          type="date"
          value={filters.from ?? ''}
          onChange={(e) => set('from', e.target.value)}
        />
        <Field label="To" type="date" value={filters.to ?? ''} onChange={(e) => set('to', e.target.value)} />
      </form>
      {q.isPending && <Skeleton height={300} />}
      {q.isError && <Notice tone="danger">{(q.error as ApiError).message}</Notice>}
      {q.isSuccess && items.length === 0 && <Notice tone="neutral">No entries match these filters.</Notice>}
      {items.length > 0 && (
        <ol className="m-0 list-none rounded-card bg-court-deep px-[18px] py-2 text-white">
          {items.map((a) => (
            <li key={a.id} className="border-b border-white/10 last:border-b-0">
              <button
                type="button"
                onClick={() => setOpen(a)}
                className="flex w-full flex-wrap gap-x-3.5 gap-y-1 py-3 text-left font-mono text-[13px] font-medium hover:bg-white/5"
              >
                <span className="w-[104px] text-white/80">
                  {a.time ? STAMP.format(new Date(a.time)) : '—'}
                </span>
                <span className="w-[120px] truncate text-lime">{a.actor.name}</span>
                <span className="min-w-[200px] flex-1 break-words">
                  {a.action}
                  {a.summary ? ` · ${a.summary}` : ''}
                </span>
              </button>
            </li>
          ))}
        </ol>
      )}
      <LoadMore q={q} auto />
      <Sheet
        open={open !== null}
        onOpenChange={(o) => !o && setOpen(null)}
        eyebrow={open ? `${open.collection ?? ''} · ${open.documentId ?? ''}` : undefined}
        title={open?.action ?? ''}
        description={
          open
            ? `${open.actor.name}${open.actor.role ? ` (${open.actor.role})` : ''} · ${open.time ? `${dayLabel(bahrainYmd(open.time))} ${hhmm(open.time)}` : ''}${open.ip ? ` · ${open.ip}` : ''}`
            : undefined
        }
      >
        {open && (
          <div className="flex flex-col gap-3">
            {open.summary && <p className="m-0 text-sm font-medium">{open.summary}</p>}
            <Json label="Before" value={open.before} />
            <Json label="After" value={open.after} />
            <p className="m-0 text-xs text-muted">
              Passwords and tokens are never stored; phone numbers show the last 4 digits.
            </p>
          </div>
        )}
      </Sheet>
    </section>
  )
}
