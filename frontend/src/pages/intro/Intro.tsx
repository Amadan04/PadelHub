import { useQuery } from '@tanstack/react-query'
import { Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { api } from '@/api/client'
import { usePageTitle } from '@/app/usePageTitle'
import { homeFor, useAuth } from '@/auth/context'
import { Button } from '@/components/ui'
import { CourtCanvas } from '@/components/three/CourtCanvas'
import { cn } from '@/lib/cn'

const ONB = [
  [
    'Every club, one screen',
    'Live free courts at clubs in all four governorates. No more “any court tonight?” messages at midnight.',
  ],
  ['Bring your four', 'Invite up to three friends. Everyone sees their exact share, down to the last fils.'],
  [
    'Never miss a freed slot',
    'Join the waitlist on a full court. The moment someone cancels, you get the ping.',
  ],
] as const

export const ONBOARDED_KEY = 'ph_onboarded'

function onboarded(): boolean {
  try {
    return localStorage.getItem(ONBOARDED_KEY) === '1'
  } catch {
    return false
  }
}

function markOnboarded() {
  try {
    localStorage.setItem(ONBOARDED_KEY, '1')
  } catch {
    /* private mode */
  }
}

interface Stats {
  clubsLive: number
  courtsFreeTonight: number
}

/** 1a Splash (`/`) and 1b Onboarding (`/welcome?step=1..3`) share one 3D canvas; the camera glides views 0→3. */
export default function Intro() {
  const { pathname } = useLocation()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { user, status } = useAuth()
  const onb = pathname.startsWith('/welcome')
  const step = Math.min(3, Math.max(1, Number(params.get('step') ?? 1) || 1))
  usePageTitle(onb ? `Welcome · step ${step} of 3` : null)
  const stats = useQuery({
    queryKey: ['clubs', 'stats'],
    queryFn: ({ signal }) => api<Stats>('/clubs/stats', { signal }),
    staleTime: 60_000,
  })

  if (status === 'authed' && user) return <Navigate to={homeFor(user.role)} replace />

  const start = () => {
    if (onboarded()) navigate('/play', { state: { t: 'fwd' } })
    else navigate('/welcome?step=1', { replace: false })
  }
  const next = () => {
    if (step >= 3) {
      markOnboarded()
      navigate('/register', { state: { t: 'zoom' } })
    } else navigate(`/welcome?step=${step + 1}`)
  }
  const skip = () => {
    markOnboarded()
    navigate('/play', { state: { t: 'fwd' } })
  }
  const [title, body] = ONB[step - 1] ?? ONB[0]

  return (
    <div className="relative min-h-svh flex-1 overflow-hidden bg-bg">
      <CourtCanvas
        mode="hero"
        view={(onb ? step : 0) as 0 | 1 | 2 | 3}
        className="absolute inset-0"
        summary="A padel court with four players rallying."
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: 'linear-gradient(180deg, rgb(244 246 249 / 0) 38%, rgb(244 246 249 / .94) 80%)',
        }}
      />
      <header className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between px-[clamp(24px,5cqw,72px)] pt-[58px]">
        <div className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="size-7 rounded-full bg-lime shadow-[inset_-5px_-5px_0_rgb(0_0_0/.14)]"
          />
          <span className="display text-[22px] leading-none">PadelHub</span>
        </div>
        {stats.data && (
          <span className="rounded-control border border-border bg-surface px-3 py-[7px] text-xs font-semibold whitespace-nowrap">
            Bahrain · {stats.data.clubsLive} clubs live
          </span>
        )}
      </header>

      {!onb ? (
        <section className="pointer-events-none absolute bottom-0 left-0 flex w-full max-w-[700px] flex-col gap-[18px] pr-7 pb-11 pl-[clamp(28px,5cqw,72px)]">
          {stats.data && (
            <div className="eyebrow flex items-center gap-2 text-court">
              <span aria-hidden="true" className="size-2 rounded-full bg-court" />
              {stats.data.courtsFreeTonight} courts free tonight
            </div>
          )}
          <h1 className="t-hero m-0 [text-wrap:balance]">Book the court. Bring the four.</h1>
          <p className="lead m-0 max-w-[440px] text-muted [text-wrap:pretty]">
            Live courts across Bahrain. Book in seconds, split to the fils, send it to the group.
          </p>
          <div className="pointer-events-auto flex flex-wrap gap-2.5">
            <Button size="lg" className="px-[26px]" onClick={start}>
              Start playing
            </Button>
            <Button
              size="lg"
              variant="ghost"
              className="px-[22px]"
              onClick={() => navigate('/login', { state: { t: 'zoom' } })}
            >
              I have an account
            </Button>
          </div>
          <p className="m-0 text-xs font-medium text-muted">
            Drag the court to look around · tap it to speed up the rally
          </p>
        </section>
      ) : (
        <section
          aria-labelledby="onb-title"
          className="pointer-events-none absolute inset-x-0 bottom-0 px-4 pt-4 pb-7 pl-[clamp(16px,5cqw,72px)]"
        >
          <div className="pointer-events-auto flex w-full max-w-[420px] flex-col gap-3 rounded-card border border-border bg-surface p-6 shadow-card">
            <div className="eyebrow text-court">Step {step} of 3</div>
            <h1 id="onb-title" className="display m-0 text-[30px] leading-[1.05]">
              {title}
            </h1>
            <p className="m-0 leading-normal text-muted [text-wrap:pretty]">{body}</p>
            <div className="mt-1.5 flex items-center gap-2.5">
              <div className="flex flex-1 gap-1.5" aria-hidden="true">
                {[1, 2, 3].map((i) => (
                  <span
                    key={i}
                    className={cn(
                      'h-2 rounded-control',
                      i === step ? 'w-[22px] bg-lime' : 'w-2 rounded-full bg-border',
                    )}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={skip}
                className="min-h-11 px-2.5 text-sm font-semibold text-muted"
              >
                Skip
              </button>
              <Button onClick={next}>{step >= 3 ? "Let's go" : 'Next'}</Button>
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
