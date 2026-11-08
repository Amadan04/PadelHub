import { useReducedMotionConfig } from 'framer-motion'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/cn'
import type { CourtSceneProps } from './CourtScene'
import { canUseWebGL } from './webgl'

const CourtStage = lazy(() => import('./CourtStage'))

const POSTER = { avif: '/court-poster.avif', webp: '/court-poster.webp' }

/**
 * Lazy 3D court (spec/08): shows the static poster first (hero/celebrate), mounts the WebGL canvas when the
 * browser is idle and it is on screen, then cross-fades it in. No WebGL, a low-memory device or repeated
 * frame drops keep the poster. Rendering pauses off-screen and in hidden tabs. The canvas is aria-hidden; a
 * visually-hidden live summary states what it shows.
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
  const [visible, setVisible] = useState(true)
  const [hidden, setHidden] = useState(typeof document !== 'undefined' && document.hidden)

  useEffect(() => {
    if (!canUseWebGL()) {
      setFailed(true)
      return
    }
    const start = () => setMount(true)
    if ('requestIdleCallback' in window) {
      const id = window.requestIdleCallback(start, { timeout: 1200 })
      return () => window.cancelIdleCallback(id)
    }
    const id = globalThis.setTimeout(start, 200)
    return () => globalThis.clearTimeout(id)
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

  const showPoster = poster && scene.mode !== 'picker'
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
              {...scene}
              reducedMotion={reduced}
              frameloop={frameloop}
              onReady={() => setReady(true)}
              onFail={() => setFailed(true)}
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
