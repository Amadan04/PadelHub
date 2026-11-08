import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { Notice, Segmented } from '@/components/ui'
import { rejectionText, type Rejection } from '@/features/manager/api'

type Tab = 'today' | 'reports'

/** Eyebrow + H1 + Today/Reports segmented (in page on desktop; the tab bar covers it on mobile). */
export function ManagerHeader({ eyebrow, title, tab }: { eyebrow: ReactNode; title: string; tab: Tab }) {
  const navigate = useNavigate()
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <div className="eyebrow text-muted">{eyebrow}</div>
        <h1 className="t-h1 m-0 mt-1">{title}</h1>
      </div>
      <Segmented<Tab>
        label="Manager view"
        value={tab}
        onChange={(v) => navigate(v === 'today' ? '/manager' : '/manager/reports')}
        options={[
          { value: 'today', label: 'Today' },
          { value: 'reports', label: 'Reports' },
        ]}
        className="hidden desk:flex"
      />
    </div>
  )
}

/** Club status banner when the club isn't approved (spec/07 1p). */
export function ClubStatusBanner({
  status,
  rejection,
  onFix,
}: {
  status: 'pending' | 'approved' | 'rejected' | 'suspended'
  rejection: Rejection | null
  onFix: () => void
}) {
  if (status === 'approved') return null
  if (status === 'pending')
    return (
      <Notice tone="lime">
        Your club is waiting for approval. You can set up courts, hours and prices meanwhile.
      </Notice>
    )
  if (status === 'rejected')
    return (
      <Notice tone="danger" className="flex flex-wrap items-center gap-3">
        <span className="flex-1">Changes needed: {rejectionText(rejection)}.</span>
        <button
          type="button"
          className="font-semibold text-court underline-offset-4 hover:underline"
          onClick={onFix}
        >
          Fix and resubmit
        </button>
      </Notice>
    )
  return (
    <Notice tone="danger">
      Your club is suspended and hidden from players. Existing bookings stay; contact PadelHub to reinstate
      it.
    </Notice>
  )
}
