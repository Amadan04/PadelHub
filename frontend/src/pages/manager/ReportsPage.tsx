import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { ApiError } from '@/api/client'
import { usePageTitle } from '@/app/usePageTitle'
import { useAuth } from '@/auth/context'
import { Bar, Button, KpiTile, Notice, Skeleton } from '@/components/ui'
import { useToast } from '@/components/ui/toast-context'
import { downloadReportCsv, useReport } from '@/features/manager/api'
import { bhdGrouped, weekOf } from '@/features/manager/format'
import { addDays, bahrainYmd } from '@/lib/time'
import { ManagerHeader } from './ManagerHeader'

function signed(n: number, unit = ''): string {
  const v = Math.round(n * 10) / 10
  return `${v > 0 ? '+' : v < 0 ? '−' : '±'}${Math.abs(v)}${unit}`
}

export default function ReportsPage() {
  const [params, setParams] = useSearchParams()
  const toast = useToast()
  const { user } = useAuth()
  const [defFrom, defTo] = weekOf(bahrainYmd())
  const from = params.get('from') ?? defFrom
  const to = params.get('to') ?? defTo
  const q = useReport(from, to)
  const r = q.data
  const [exporting, setExporting] = useState(false)
  usePageTitle('Reports')
  const span = Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000) + 1
  const shift = (dir: -1 | 1) => {
    const f = addDays(from, dir * span)
    const t = addDays(to, dir * span)
    setParams(f === defFrom && t === defTo ? {} : { from: f, to: t }, { replace: true })
  }
  const vs = r?.isWeek ? 'vs last week' : 'vs previous period'
  const maxPeak = Math.max(1, ...(r?.peakHours.map((p) => p.pct) ?? [1]))

  return (
    <div className="page flex flex-col gap-[18px] !pt-4" style={{ maxWidth: 1160 }}>
      <ManagerHeader tab="reports" title="Reports" eyebrow={user?.club?.name ?? 'Club reports'} />
      <div className="flex items-center gap-2 self-start rounded-control border border-border bg-surface p-1">
        <Button
          size="sm"
          variant="ghost"
          className="!border-transparent"
          aria-label="Previous week"
          onClick={() => shift(-1)}
        >
          ‹
        </Button>
        <span className="min-w-[150px] text-center text-sm font-semibold" aria-live="polite">
          {r?.label ?? '…'}
        </span>
        <Button
          size="sm"
          variant="ghost"
          className="!border-transparent"
          aria-label="Next week"
          disabled={to >= defTo}
          onClick={() => shift(1)}
        >
          ›
        </Button>
      </div>

      {q.isPending && <Skeleton height={140} />}
      {q.isError && (
        <Notice tone="danger" className="flex items-center gap-3">
          <span className="flex-1">{(q.error as ApiError).message}</span>
          <Button size="sm" variant="ghost" onClick={() => void q.refetch()}>
            Retry
          </Button>
        </Notice>
      )}
      {r && (
        <>
          <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
            <KpiTile
              size={30}
              label="Occupancy"
              value={`${r.kpis.occupancy}%`}
              delta={`${signed(r.deltas.occupancy, '%')} ${vs}`}
            />
            <KpiTile
              size={30}
              label="Bookings"
              value={String(r.kpis.bookings)}
              delta={`${signed(r.deltas.bookings)} ${vs}`}
            />
            <KpiTile
              size={30}
              label="No-show rate"
              value={`${r.kpis.noShowRate}%`}
              delta={`${signed(r.deltas.noShowRate, '%')} ${vs}`}
            />
            <KpiTile
              size={30}
              label="Est. revenue"
              value={bhdGrouped(r.kpis.revenue)}
              delta="From completed bookings"
            />
          </div>
          <div
            className="grid gap-4"
            style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))' }}
          >
            <section
              aria-labelledby="peak-h"
              className="flex flex-col gap-3.5 rounded-card border border-border bg-surface p-[18px]"
            >
              <h2 id="peak-h" className="t-section m-0">
                Peak hours · {r.isWeek ? 'this week' : 'this period'}
              </h2>
              {r.peakHours.length === 0 ? (
                <p className="m-0 text-sm text-muted">The club had no open slots in this period.</p>
              ) : (
                <div
                  className="relative overflow-x-auto [contain:inline-size]"
                  role="region"
                  aria-label="Peak hours chart"
                  tabIndex={0}
                >
                  <div
                    className="flex h-[180px] items-end gap-2.5"
                    style={{ minWidth: r.peakHours.length * 42 }}
                  >
                    {r.peakHours.map((p, i) => (
                      <div
                        key={p.time}
                        className="flex h-full flex-1 flex-col items-center justify-end gap-1.5"
                      >
                        <div className="text-[11px] font-semibold text-muted" aria-hidden="true">
                          {p.pct}%
                        </div>
                        <Bar
                          className="w-full flex-1"
                          value={p.pct}
                          max={Math.max(100, maxPeak)}
                          tone="lime"
                          index={i}
                          label={`${p.time}: ${p.pct}% booked, ${p.bookings} bookings`}
                        />
                        <div className="text-[11px] font-semibold" aria-hidden="true">
                          {p.time}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
            <section
              aria-labelledby="occ-h"
              className="flex flex-col gap-3.5 rounded-card border border-border bg-surface p-[18px]"
            >
              <h2 id="occ-h" className="t-section m-0">
                Occupancy by court
              </h2>
              {r.occupancyByCourt.map((c, i) => (
                <div key={c.courtId} className="flex items-center gap-3">
                  <div className="w-[62px] text-[13px] font-semibold" aria-hidden="true">
                    {c.label}
                  </div>
                  <Bar
                    axis="x"
                    className="flex-1 !h-3.5"
                    value={c.pct}
                    max={100}
                    index={i}
                    label={`${c.label}: ${c.pct}% occupied`}
                  />
                  <div className="w-10 text-right font-mono text-[13px] font-bold" aria-hidden="true">
                    {c.pct}%
                  </div>
                </div>
              ))}
              <Button
                variant="ghost"
                className="mt-auto self-start"
                loading={exporting}
                onClick={async () => {
                  setExporting(true)
                  try {
                    toast(`${await downloadReportCsv(from, to, r.csvName)} downloaded`)
                  } catch (e) {
                    toast((e as ApiError).message ?? "Couldn't export the CSV.")
                  } finally {
                    setExporting(false)
                  }
                }}
              >
                Export CSV
              </Button>
            </section>
          </div>
        </>
      )}
    </div>
  )
}
