import { useMutation, useQueryClient } from '@tanstack/react-query'
import { m as motion, useReducedMotionConfig } from 'framer-motion'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { ApiError } from '@/api/client'
import { qk } from '@/api/keys'
import { usePageTitle } from '@/app/usePageTitle'
import { Button, EmptyState, Notice, Skeleton } from '@/components/ui'
import { Sheet } from '@/components/ui/Sheet'
import { useToast } from '@/components/ui/toast-context'
import {
  alertActions,
  useNotifications,
  type InvitationSummary,
  type NotificationItem,
} from '@/features/alerts/api'
import { PaymentSheet } from '@/features/booking/PaymentSheet'
import { cn } from '@/lib/cn'
import { listItemMotion } from '@/lib/motion'
import { relative } from '@/lib/time'

const first = (n: string) => n.split(' ')[0] ?? n

/** 1i Alerts: newest first; invites accept/decline (share_card asks how to pay), freed slots, prompts. */
export default function AlertsPage() {
  const q = useNotifications()
  const reduced = useReducedMotionConfig() ?? false
  const qc = useQueryClient()
  const toast = useToast()
  const navigate = useNavigate()
  usePageTitle('Alerts')
  const [ask, setAsk] = useState<{ n: NotificationItem; inv: InvitationSummary } | null>(null)
  const [paying, setPaying] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<{ id: string; text: string } | null>(null)

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: qk.notifications })
    void qc.invalidateQueries({ queryKey: qk.unread })
    void qc.invalidateQueries({ queryKey: qk.bookingsAll })
  }
  const readAll = useMutation({ mutationFn: alertActions.readAll, onSuccess: refresh })
  const markRead = (n: NotificationItem) => {
    if (!n.read) void alertActions.read(n.id).then(refresh)
  }

  const run = async (n: NotificationItem, fn: () => Promise<unknown>) => {
    setBusy(n.id)
    setError(null)
    try {
      await fn()
    } catch (e) {
      setError({ id: n.id, text: (e as ApiError).message })
    } finally {
      setBusy(null)
    }
  }

  const accepted = (inv: InvitationSummary) => {
    toast(
      `Added to My bookings. Your share is ${inv.share.startsWith('BHD') ? inv.share : `BHD ${inv.share}`}.`,
    )
    refresh()
  }

  const onAccept = (n: NotificationItem) =>
    run(n, async () => {
      const id = String(n.data.invitationId)
      const inv = await alertActions.invitation(id)
      if (inv.payMode === 'share_card' && !inv.coveredByBooker && inv.shareFils > 0) {
        setAsk({ n, inv })
        return
      }
      await alertActions.accept(id, false)
      accepted(inv)
    })

  const onDecline = (n: NotificationItem) =>
    run(n, async () => {
      await alertActions.decline(String(n.data.invitationId))
      refresh()
    })

  const go = (n: NotificationItem, t: 'rise' | 'fwd' = 'rise') => {
    markRead(n)
    if (n.data.path) navigate(n.data.path, { state: { t } })
  }

  const items = q.data?.pages.flatMap((p) => p.items) ?? []
  const anyUnread = items.some((n) => !n.read)

  return (
    <div className="page flex flex-col gap-3 !pt-4" style={{ maxWidth: 760 }}>
      <div className="flex items-end justify-between gap-2.5">
        <h1 className="t-h1 m-0">Alerts</h1>
        {anyUnread && (
          <Button
            variant="link"
            className="text-sm"
            loading={readAll.isPending}
            onClick={() => readAll.mutate()}
          >
            Mark all read
          </Button>
        )}
      </div>
      {q.isPending && <Skeleton height={120} />}
      {q.isError && <Notice tone="danger">{(q.error as ApiError).message}</Notice>}
      {q.isSuccess && items.length === 0 && <EmptyState title="You're all caught up." />}

      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        {items.map((n, idx) => {
          const invite = n.type === 'invite_received'
          return (
            <motion.li
              key={n.id}
              {...listItemMotion(Math.min(idx, 8), reduced)}
              className="flex gap-3 rounded-card border border-border bg-surface p-4"
            >
              <span
                aria-hidden="true"
                className={cn('mt-1.5 size-2.5 flex-none rounded-full', n.read ? 'bg-border' : 'bg-lime')}
              />
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <div className="flex justify-between gap-2">
                  <h2 className="m-0 text-[15px] font-bold">
                    {!n.read && <span className="sr-only">Unread: </span>}
                    {n.title}
                  </h2>
                  <time
                    dateTime={new Date(n.createdAt).toISOString()}
                    className="flex-none text-xs font-medium text-muted"
                  >
                    {relative(n.createdAt)}
                  </time>
                </div>
                <p className="m-0 text-sm leading-[1.45] font-medium text-muted">{n.body}</p>

                {invite && n.actionState === 'pending' && (
                  <div className="mt-1 flex gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      loading={busy === n.id}
                      onClick={() => void onAccept(n)}
                    >
                      Accept
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={busy === n.id}
                      onClick={() => void onDecline(n)}
                    >
                      Decline
                    </Button>
                  </div>
                )}
                {invite && n.actionState === 'accepted' && (
                  <div className="text-[13px] font-semibold text-court">Accepted · added to My bookings</div>
                )}
                {invite && n.actionState === 'declined' && (
                  <div className="text-[13px] font-semibold text-court">
                    Declined · {first(n.title.replace(/ invited you to play$/, ''))} can invite someone else
                  </div>
                )}
                {invite && n.actionState === 'done' && (
                  <div className="text-[13px] font-semibold text-muted">This game has started.</div>
                )}
                {n.type === 'slot_freed' && n.data.path && (
                  <Button size="sm" className="mt-1 self-start" onClick={() => go(n)}>
                    Book it now
                  </Button>
                )}
                {n.type === 'review_prompt' && n.data.path && (
                  <Button size="sm" className="mt-1 self-start font-bold" onClick={() => go(n)}>
                    Rate it
                  </Button>
                )}
                {n.type === 'payment_reminder' && (
                  <Button
                    size="sm"
                    className="mt-1 self-start"
                    onClick={() => go({ ...n, data: { ...n.data, path: '/bookings' } }, 'fwd')}
                  >
                    Pay now
                  </Button>
                )}
                {error?.id === n.id && (
                  <Notice tone="danger" role="alert">
                    {error.text}
                  </Notice>
                )}
              </div>
            </motion.li>
          )
        })}
      </ul>
      {q.hasNextPage && (
        <Button
          variant="ghost"
          className="self-center"
          loading={q.isFetchingNextPage}
          onClick={() => void q.fetchNextPage()}
        >
          Show older
        </Button>
      )}

      <Sheet
        open={ask !== null && !paying}
        onOpenChange={(o) => !o && setAsk(null)}
        eyebrow={ask ? `${ask.inv.clubName} · ${ask.inv.whenLabel}` : undefined}
        title={ask ? `Your share BHD ${ask.inv.share.replace(/^BHD /, '')}` : ''}
        description="Pay now and you're settled, or pay at the desk when you arrive."
      >
        <div className="flex flex-col gap-2.5">
          <Button size="lg" onClick={() => setPaying(true)}>
            Pay now by card
          </Button>
          <Button
            size="lg"
            variant="ghost"
            loading={ask !== null && busy === ask.n.id}
            onClick={() =>
              ask &&
              void run(ask.n, async () => {
                await alertActions.accept(String(ask.n.data.invitationId), false)
                accepted(ask.inv)
                setAsk(null)
              })
            }
          >
            I'll pay at the club
          </Button>
        </div>
      </Sheet>
      <PaymentSheet
        open={paying}
        amountFils={ask?.inv.shareFils ?? 0}
        onClose={() => setPaying(false)}
        onPay={async (token) => {
          if (!ask) return
          await alertActions.accept(String(ask.n.data.invitationId), true, token)
          accepted(ask.inv)
          setPaying(false)
          setAsk(null)
        }}
      />
    </div>
  )
}
