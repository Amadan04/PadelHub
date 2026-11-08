import { useQuery } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { api, type ApiError } from '@/api/client'
import { usePageTitle } from '@/app/usePageTitle'
import { useAuth } from '@/auth/context'
import { Button, Notice, Skeleton } from '@/components/ui'

interface PublicBooking {
  code: string
  clubName: string
  clubSlug: string
  courtNumber: number
  whenLabel: string
  timeLabel: string
  status: string
  bookingId: string | null
}

interface ClaimPreview {
  clubName: string
  courtNumber: number | null
  whenLabel: string
  timeLabel: string
  bookerName: string
  share: string
  email: string
  hasAccount: boolean
}

function Ticket({ rows, title }: { title: string; rows: Array<[string, string]> }) {
  return (
    <div className="flex flex-col gap-3 rounded-card bg-court-deep p-5 text-white">
      <div className="t-sheet">{title}</div>
      <dl className="m-0 grid grid-cols-2 gap-2.5 text-sm font-medium">
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt className="text-xs opacity-60">{k}</dt>
            <dd className="m-0">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

/** /b/{code} (from WhatsApp): players on it go to My bookings; everyone else sees the ticket. */
export function SharedBooking() {
  const { code = '' } = useParams()
  const { status } = useAuth()
  const navigate = useNavigate()
  usePageTitle('Padel booking')
  const q = useQuery({
    queryKey: ['public-booking', code, status],
    queryFn: ({ signal }) => api<PublicBooking>(`/b/${encodeURIComponent(code)}`, { signal }),
    enabled: status !== 'loading',
  })
  const b = q.data
  if (b?.bookingId) return <Navigate to={`/bookings?open=${b.bookingId}`} replace />
  const [day = '', time = ''] = (b?.whenLabel ?? '').split(', ')
  return (
    <div className="page flex flex-col gap-4 !pt-6" style={{ maxWidth: 520 }}>
      <h1 className="eyebrow m-0 text-court">Padel game · {code.toUpperCase()}</h1>
      {(q.isPending || status === 'loading') && <Skeleton height={180} />}
      {q.isError && (
        <Notice tone="danger">
          {(q.error as ApiError).status === 404
            ? "That booking link isn't valid."
            : (q.error as ApiError).message}
        </Notice>
      )}
      {b && (
        <>
          <Ticket
            title={b.clubName}
            rows={[
              ['Court', `Court ${b.courtNumber}`],
              ['Date', day],
              ['Time', b.timeLabel || time],
              [
                'Status',
                b.status === 'cancelled' ? 'Cancelled' : b.status === 'completed' ? 'Played' : 'Booked',
              ],
            ]}
          />
          <p className="m-0 text-sm font-medium text-muted">
            Someone shared their PadelHub game with you. Want your own court?
          </p>
        </>
      )}
      <Button size="lg" className="self-start" onClick={() => navigate('/play', { state: { t: 'fwd' } })}>
        Find your own court
      </Button>
    </div>
  )
}

/** /invite/{token}: email invites for people without an account; after auth the invite is attached. */
export function InviteClaim() {
  const { token = '' } = useParams()
  const { user, status } = useAuth()
  const navigate = useNavigate()
  usePageTitle("You're invited")
  const q = useQuery({
    queryKey: ['invite-claim', token],
    queryFn: ({ signal }) => api<ClaimPreview>('/invitations/claim', { signal, query: { token } }),
    retry: false,
  })
  const [claimError, setClaimError] = useState<string | null>(null)
  const claimed = useRef(false)

  // signed in (e.g. back from "I have an account"): attach the invite, then answer it in Alerts
  useEffect(() => {
    if (status !== 'authed' || !user || user.role !== 'player' || claimed.current || !q.isSuccess) return
    claimed.current = true
    api<{ invitationId: string }>('/invitations/claim', { method: 'POST', body: { token } }).then(
      () => navigate('/alerts', { replace: true, state: { t: 'rise' } }),
      (e: ApiError) => setClaimError(e.message),
    )
  }, [status, user, q.isSuccess, token, navigate])

  const inv = q.data
  const next = encodeURIComponent(`/invite/${token}`)
  return (
    <div className="page flex flex-col gap-4 !pt-6" style={{ maxWidth: 520 }}>
      <h1 className="eyebrow m-0 text-court">You're invited</h1>
      {q.isPending && <Skeleton height={200} />}
      {q.isError && (
        <Notice tone="neutral">
          {(q.error as ApiError).code === 'LINK_EXPIRED'
            ? 'This game has already started or the invite was withdrawn.'
            : (q.error as ApiError).message}
        </Notice>
      )}
      {inv && (
        <>
          <Ticket
            title={inv.clubName}
            rows={[
              ['Court', inv.courtNumber ? `Court ${inv.courtNumber}` : '–'],
              ['Date', inv.whenLabel.split(', ')[0] ?? ''],
              ['Time', inv.timeLabel],
              ['Invited by', inv.bookerName],
              ['Your share', inv.share.startsWith('BHD') ? inv.share : `BHD ${inv.share}`],
            ]}
          />
          {claimError && (
            <Notice tone="danger" role="alert">
              {claimError}
            </Notice>
          )}
          {status !== 'authed' && (
            <div className="flex flex-col gap-2.5">
              <Button
                size="lg"
                onClick={() =>
                  // the email travels in navigation state, never in the URL
                  navigate(`/register?invite=${encodeURIComponent(token)}&next=%2Falerts`, {
                    state: { t: 'zoom', email: inv.email },
                  })
                }
              >
                Create account to accept
              </Button>
              <Button
                size="lg"
                variant="ghost"
                onClick={() => navigate(`/login?next=${next}`, { state: { t: 'zoom' } })}
              >
                I have an account
              </Button>
            </div>
          )}
          {status === 'authed' && user?.role !== 'player' && (
            <Notice tone="neutral">Invites are for player accounts. Log out and use a player account.</Notice>
          )}
        </>
      )}
    </div>
  )
}
