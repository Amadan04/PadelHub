import { useNavigate } from 'react-router-dom'
import { usePageTitle } from '@/app/usePageTitle'
import { Button } from '@/components/ui'

/** 404 (spec/07): court-deep panel, eyebrow "404", H1 "Out of bounds.", Back to Play. */
export function NotFound() {
  usePageTitle('Not found')
  const navigate = useNavigate()
  return (
    <div className="page grid flex-1 place-items-center" style={{ maxWidth: 760 }}>
      <section className="flex w-full flex-col items-start gap-4 rounded-card bg-court-deep p-8 text-white">
        <div className="eyebrow text-lime">404</div>
        <h1 className="t-h1 m-0">Out of bounds.</h1>
        <p className="lead m-0 text-white/85">That page isn't on the court. Let's get you back in play.</p>
        <Button onClick={() => navigate('/play', { state: { t: 'back' } })}>Back to Play</Button>
      </section>
    </div>
  )
}

/** Generic route error: "Something went wrong on our side." + Retry. */
export function RouteError() {
  usePageTitle('Error')
  return (
    <div className="page grid flex-1 place-items-center" style={{ maxWidth: 760 }}>
      <section className="flex w-full flex-col items-start gap-4 rounded-card border border-border bg-surface p-8">
        <div className="eyebrow text-danger">Error</div>
        <h1 className="t-h1 m-0">Something went wrong on our side.</h1>
        <Button variant="dark" onClick={() => window.location.reload()}>
          Retry
        </Button>
      </section>
    </div>
  )
}
