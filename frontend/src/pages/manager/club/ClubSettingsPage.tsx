import type { ComponentType } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import type { ApiError } from '@/api/client'
import { usePageTitle } from '@/app/usePageTitle'
import { Button, Notice, Skeleton } from '@/components/ui'
import { useClubSettings } from '@/features/manager/settings'
import { cn } from '@/lib/cn'
import { ClubStatusBanner } from '../ManagerHeader'
import { CourtsSection } from './CourtsSection'
import { HoursSection } from './HoursSection'
import { MaintenanceSection } from './MaintenanceSection'
import { SettingsProvider } from './parts'
import { useSettings } from './context'
import { PricingSection } from './PricingSection'
import { PoliciesSection, ProfileSection } from './ProfileSection'
import { SpecialSection } from './SpecialSection'

interface Section {
  key: string
  label: string
  Component: ComponentType
}

const SECTIONS: Section[] = [
  { key: 'profile', label: 'Profile', Component: ProfileSection },
  { key: 'courts', label: 'Courts', Component: CourtsSection },
  { key: 'hours', label: 'Hours & slots', Component: HoursSection },
  { key: 'pricing', label: 'Pricing', Component: PricingSection },
  { key: 'special', label: 'Special days', Component: SpecialSection },
  { key: 'maintenance', label: 'Maintenance', Component: MaintenanceSection },
  { key: 'policies', label: 'Policies', Component: PoliciesSection },
]

function Current({ section }: { section: Section }) {
  const { club, generation } = useSettings()
  // remount on a new version so drafts start from the saved settings; while a form has unsaved
  // edits the version is held (useHoldWhileDirty), so a refetch on window focus doesn't wipe them
  return <section.Component key={`${section.key}-${club.version}-${generation}`} />
}

/** /manager/club/{section}: secondary nav (chips on mobile, list on desktop), one card per section. */
export default function ClubSettingsPage() {
  const { '*': rest = '' } = useParams()
  const key = rest.split('/')[0] || ''
  const q = useClubSettings()
  const section = SECTIONS.find((s) => s.key === key)
  usePageTitle(section ? `Club · ${section.label}` : 'Club')
  if (!section) return <Navigate to="/manager/club/profile" replace />

  return (
    <div className="page flex flex-col gap-[18px] !pt-4" style={{ maxWidth: 1160 }}>
      <div>
        <div className="eyebrow text-muted">{q.data?.name ?? ' '}</div>
        <h1 className="t-h1 m-0 mt-1">Club</h1>
      </div>
      {q.data && (
        <ClubStatusBanner
          status={q.data.status}
          rejection={q.data.rejection}
          onFix={() => document.getElementById('settings-body')?.focus()}
        />
      )}
      <div className="flex flex-col gap-4 desk:flex-row desk:items-start">
        <nav aria-label="Club settings" className="desk:w-[220px] desk:flex-none">
          <ul className="m-0 flex list-none gap-2 overflow-x-auto p-0 pb-1 desk:flex-col desk:gap-1 desk:overflow-visible">
            {SECTIONS.map((s) => {
              const on = s.key === section.key
              return (
                <li key={s.key} className="flex-none">
                  <Link
                    to={`/manager/club/${s.key}`}
                    aria-current={on ? 'page' : undefined}
                    className={cn(
                      'block rounded-control border px-[14px] py-[9px] text-[13px] whitespace-nowrap desk:border-transparent desk:px-3 desk:py-2.5 desk:text-sm',
                      on
                        ? 'border-ink bg-ink font-semibold text-white desk:bg-surface desk:text-ink desk:shadow-segment'
                        : 'border-border bg-surface font-medium desk:bg-transparent desk:text-muted desk:hover:bg-surface',
                    )}
                  >
                    {s.label}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>
        <div id="settings-body" tabIndex={-1} className="min-w-0 flex-1 outline-none">
          {q.isPending && <Skeleton height={320} />}
          {q.isError && (
            <Notice tone="danger" className="flex items-center gap-3">
              <span className="flex-1">{(q.error as ApiError).message}</span>
              <Button size="sm" variant="ghost" onClick={() => void q.refetch()}>
                Retry
              </Button>
            </Notice>
          )}
          {q.data && (
            <SettingsProvider club={q.data}>
              <Current section={section} />
            </SettingsProvider>
          )}
        </div>
      </div>
    </div>
  )
}
