import { MotionConfig } from 'framer-motion'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { usePageTitle } from '@/app/usePageTitle'
import { ChipButton } from '@/components/ui'
import { CourtCanvas } from '@/components/three/CourtCanvas'
import type { CourtState } from '@/components/three/courtSpec'

/**
 * /dev/court?mode=hero|picker|celebrate&view=0..3&bare=1 — the 3D court on its own (dev/demo builds), used to
 * check the port against padel-court.js and to render the poster (`bare=1` hides the controls).
 */
export default function DevCourt() {
  usePageTitle('3D court')
  const [q, setQ] = useSearchParams()
  const mode = (q.get('mode') ?? 'hero') as 'hero' | 'picker' | 'celebrate'
  const view = Number(q.get('view') ?? 0) as 0 | 1 | 2 | 3
  const bare = q.get('bare') === '1'
  const [states, setStates] = useState<CourtState[]>(['free', 'booked', 'free', 'free'])
  const [sel, setSel] = useState<number | null>(2)
  const set = (k: string, v: string) => setQ((p) => (p.set(k, v), p))

  const body = (
    <div
      className={bare ? 'fixed inset-0 z-[80]' : 'page flex flex-col gap-4'}
      style={bare ? undefined : { maxWidth: 1160 }}
    >
      {!bare && (
        <div className="flex flex-wrap gap-2">
          {(['hero', 'picker', 'celebrate'] as const).map((m) => (
            <ChipButton
              key={m}
              tone={mode === m ? 'selected-ink' : 'neutral'}
              pressed={mode === m}
              onClick={() => set('mode', m)}
            >
              {m}
            </ChipButton>
          ))}
          {mode === 'hero' &&
            [0, 1, 2, 3].map((v) => (
              <ChipButton
                key={v}
                tone={view === v ? 'selected-lime' : 'neutral'}
                pressed={view === v}
                onClick={() => set('view', String(v))}
              >
                View {v}
              </ChipButton>
            ))}
          {mode === 'picker' &&
            states.map((s, i) => (
              <ChipButton
                key={i}
                tone={sel === i ? 'selected-lime' : s === 'free' ? 'neutral' : 'status-neutral'}
                pressed={sel === i}
                onClick={() => setSel(i)}
              >
                Court {i + 1}
                {s !== 'free' ? ' · taken' : ''}
              </ChipButton>
            ))}
        </div>
      )}
      <CourtCanvas
        key={mode}
        mode={mode}
        view={view}
        courtStates={states}
        selected={sel}
        onCourtPick={(i) => {
          setSel(i)
          setStates((s) => s)
        }}
        poster={!bare}
        summary={
          mode === 'picker'
            ? `Court ${(sel ?? 0) + 1} selected. ${states.filter((s) => s === 'free').length} of ${states.length} courts free.`
            : undefined
        }
        className={bare ? 'size-full' : 'h-[clamp(300px,52svh,440px)] rounded-card border border-border'}
      />
    </div>
  )
  // bare = poster render: reduced motion makes the camera cut straight to the view (no glide)
  return bare ? <MotionConfig reducedMotion="always">{body}</MotionConfig> : body
}
