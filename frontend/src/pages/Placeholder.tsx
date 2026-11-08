import { usePageTitle } from '@/app/usePageTitle'

/** Temporary page for routes whose screens arrive in later phases (P4–P7). */
export function Placeholder({ title, phase }: { title: string; phase: string }) {
  usePageTitle(title)
  return (
    <div className="page flex flex-col gap-3" style={{ maxWidth: 1160 }}>
      <div className="eyebrow text-muted">Coming in {phase}</div>
      <h1 className="t-h1 m-0">{title}</h1>
    </div>
  )
}
