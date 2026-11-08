import type { ComponentType } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { usePageTitle } from '@/app/usePageTitle'
import { useOverview } from '@/features/admin/api'
import { cn } from '@/lib/cn'
import { AuditTab } from './AuditTab'
import { ClubsTab } from './ClubsTab'
import { ReviewsTab } from './ReviewsTab'
import { UsersTab } from './UsersTab'

const TABS: Array<{ key: string; label: string; Component: ComponentType }> = [
  { key: 'clubs', label: 'Pending clubs', Component: ClubsTab },
  { key: 'users', label: 'Users', Component: UsersTab },
  { key: 'reviews', label: 'Reviews', Component: ReviewsTab },
  { key: 'audit', label: 'Audit log', Component: AuditTab },
]

/** 1s/1t Admin console: /admin/{clubs|users|reviews|audit}. */
export default function AdminPage() {
  const { tab = '' } = useParams()
  const current = TABS.find((t) => t.key === tab)
  const o = useOverview()
  usePageTitle(current ? `Admin · ${current.label}` : 'Admin')
  if (!current) return <Navigate to="/admin/clubs" replace />
  const badge = (key: string) =>
    key === 'clubs' ? o.data?.pending : key === 'reviews' ? o.data?.reportedReviews : undefined

  return (
    <div className="page flex flex-col gap-4 !pt-4" style={{ maxWidth: 1080 }}>
      <div>
        <div className="eyebrow text-muted">
          PadelHub operator
          {o.data ? ` · ${o.data.clubsLive} club${o.data.clubsLive === 1 ? '' : 's'} live` : ''}
        </div>
        <h1 className="t-h1 m-0 mt-1">Admin console</h1>
      </div>
      <nav aria-label="Admin sections">
        <ul className="m-0 flex list-none gap-1.5 overflow-x-auto p-0 pb-1">
          {TABS.map((t) => {
            const on = t.key === current.key
            const n = badge(t.key)
            return (
              <li key={t.key} className="flex-none">
                <Link
                  to={`/admin/${t.key}`}
                  aria-current={on ? 'page' : undefined}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-control border px-4 py-[9px] text-[13px] whitespace-nowrap',
                    on
                      ? 'border-ink bg-court-deep font-semibold text-white'
                      : 'border-border bg-surface font-medium',
                  )}
                >
                  {t.label}
                  {!!n && (
                    <span
                      className={cn(
                        'rounded-full px-1.5 text-[11px] font-bold',
                        on ? 'bg-lime text-ink' : 'bg-fill text-ink',
                      )}
                    >
                      {n}
                      <span className="sr-only"> waiting</span>
                    </span>
                  )}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>
      <current.Component key={current.key} />
    </div>
  )
}
