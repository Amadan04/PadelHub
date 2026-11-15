import { useReducedMotionConfig } from 'framer-motion'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import posterAvif from '@/assets/court-poster.avif'
import posterWebp from '@/assets/court-poster.webp'
import { cn } from '@/lib/cn'
import type { CourtSceneProps } from './CourtScene'
import { canUseWebGL } from './webgl'

const CourtStage = lazy(() => import('./CourtStage'))

// imported, so the build gives them hashed names under /assets/ and they are cached for a year (immutable)
const POSTER = { avif: posterAvif, webp: posterWebp }
const MAX_RETRIES = 3
/** quiet time after the page's load event before the 3D chunk is fetched, unless the user interacts first */
const SETTLE_MS = 2500
const WAKE_EVENTS = ['pointerdown', 'pointermove', 'keydown', 'touchstart', 'wheel', 'scroll'] as const

/**
 * Calls `start` once the page has finished loading and settled: on the first interaction, or SETTLE_MS after the
 * load event when the browser is idle. The three.js chunk (~220 KB gz) and its shader compilation then never
 * compete with the first paint, the LCP image or the first interaction (NFR01). Returns a cleanup.
 */
function whenSettled(start: () => void): () => void {
  let done = false
  let timer: ReturnType<typeof setTimeout> | undefined
  let idle: number | undefined
  const opts = { capture: true, passive: true } as const
  const cleanup = () => {
    window.removeEventListener('load', onLoad)
    for (const e of WAKE_EVENTS) window.removeEventListener(e, go, opts)
    if (timer !== undefined) clearTimeout(timer)
    if (idle !== undefined) window.cancelIdleCallback?.(idle)
  }
  function go() {
    if (done) return
    done = true
    cleanup()
    start()
  }
  function onLoad() {
    // counted from the load event: after an in-app navigation the page loaded long ago, so it starts at once
    const nav = performance.getEntriesByType?.('navigation')[0] as PerformanceNavigationTiming | undefined
    const loadedAt = nav?.loadEventEnd || performance.now()
    timer = setTimeout(
      () => {
        if ('requestIdleCallback' in window) idle = window.requestIdleCallback(go, { timeout: 1000 })
        else go()
      },
      Math.max(0, loadedAt + SETTLE_MS - performance.now()),
    )
  }
  for (const e of WAKE_EVENTS) window.addEventListener(e, go, opts)
  if (document.readyState === 'complete') onLoad()
  else window.addEventListener('load', onLoad, { once: true })
  return () => {
    done = true
    cleanup()
  }
}

/**
 * Lazy 3D court (spec/08): shows the static poster first (hero/celebrate), mounts the WebGL canvas once the
 * page has loaded and settled (first interaction, or 2.5 s after load when idle), then cross-fades it in. No WebGL, a low-memory device or repeated
 * frame drops keep the poster. A lost WebGL context remounts the canvas (up to 3 times), then shows the
 * poster. Rendering pauses off-screen and in hidden tabs. The canvas is aria-hidden; a visually-hidden live
 * summary states what it shows.
 */
export function CourtCanvas({
  className,
  summary,
  poster = true,
  ...scene
}: Omit<CourtSceneProps, 'reducedMotion'> & {
  className?: string
  /** what the scene shows, for screen readers ("Court 2 selected. 3 of 4 courts free at 22:00.") */
  summary?: string
  poster?: boolean
}) {
  const reduced = useReducedMotionConfig() ?? false
  const box = useRef<HTMLDivElement>(null)
  const [mount, setMount] = useState(false)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  // a lost WebGL context (GPU reset, driver hiccup, too many contexts) remounts a fresh canvas a few times
  // before giving up; without this the picker went blank (white box) for the rest of the visit
  const [attempt, setAttempt] = useState(0)
  const retries = useRef(0)
  const onFail = (reason: 'lost' | 'slow') => {
    setReady(false)
    if (reason === 'lost' && retries.current < MAX_RETRIES) {
      retries.current += 1
      setAttempt((n) => n + 1)
    } else setFailed(true)
  }
  const [visible, setVisible] = useState(true)
  const [hidden, setHidden] = useState(typeof document !== 'undefined' && document.hidden)

  useEffect(() => {
    if (!canUseWebGL()) {
      setFailed(true)
      return
    }
    return whenSettled(() => setMount(true))
  }, [])

  useEffect(() => {
    const el = box.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver((es) => setVisible(es.some((e) => e.isIntersecting)))
    io.observe(el)
    const onVis = () => setHidden(document.hidden)
    document.addEventListener('visibilitychange', onVis)
    return () => {
      io.disconnect()
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [])

  // the picker has no poster while loading (it would flash a different view), but if 3D fails for good it
  // shows the poster rather than an empty box; the court buttons beside it still work
  const showPoster = poster && (scene.mode !== 'picker' || failed)
  const frameloop = !visible || hidden ? 'never' : scene.mode === 'picker' ? 'demand' : 'always'

  return (
    <div
      ref={box}
      // `relative` only as a default: next to a caller's `absolute` it would win (same specificity, later in
      // the stylesheet) and collapse the box to 0 px
      className={cn(
        !/(^|\s)!?(absolute|fixed|sticky)(\s|$)/.test(className ?? '') && 'relative',
        'overflow-hidden bg-bg',
        className,
      )}
    >
      {showPoster && (
        <picture>
          <source srcSet={POSTER.avif} type="image/avif" />
          <img
            src={POSTER.webp}
            alt=""
            aria-hidden="true"
            decoding="async"
            // React 18 only passes the lowercase attribute through (camelCase is React 19)
            {...{ fetchpriority: 'high' }}
            width={1600}
            height={900}
            className={cn(
              'absolute inset-0 size-full object-cover transition-opacity duration-500',
              ready && !failed ? 'opacity-0' : 'opacity-100',
            )}
          />
        </picture>
      )}
      {mount && !failed && (
        <div
          aria-hidden="true"
          className={cn(
            'absolute inset-0 transition-opacity duration-500',
            ready ? 'opacity-100' : 'opacity-0',
          )}
        >
          <Suspense fallback={null}>
            <CourtStage
              key={attempt}
              {...scene}
              reducedMotion={reduced}
              frameloop={frameloop}
              onReady={() => setReady(true)}
              onFail={onFail}
            />
          </Suspense>
        </div>
      )}
      {summary && (
        <p className="sr-only" aria-live="polite">
          {summary}
        </p>
      )}
    </div>
  )
}
