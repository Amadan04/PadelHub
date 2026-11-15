import { AnimatePresence, m as motion, useReducedMotionConfig } from 'framer-motion'
import { useRef, useState } from 'react'
import { useLocation, useMatches, useNavigationType, useOutlet } from 'react-router-dom'
import { cn } from '@/lib/cn'
import { defaultKind, pageMotion, type NavKind } from '@/lib/motion'

const KINDS: NavKind[] = ['fwd', 'back', 'tab', 'zoom', 'rise', 'flip']

/**
 * Route transitions (spec/06 motion): the kind comes from navigation state `{ t }`, browser back/forward
 * uses `back`, otherwise deeper = `fwd`, shallower = `back`. Reduced motion = 260 ms fade.
 * The outlet is frozen per key so the exiting page keeps rendering its own content.
 */
export function PageTransition() {
  const location = useLocation()
  const navType = useNavigationType()
  const outlet = useOutlet()
  const reduced = useReducedMotionConfig() ?? false
  const prevPath = useRef(location.pathname)
  const matches = useMatches()
  // routes that share one screen (splash + onboarding, log in + register) keep their DOM: no remount, no 3D reload
  const screen = (matches[matches.length - 1]?.handle as { screen?: string } | undefined)?.screen
  const key = screen ?? location.pathname
  const prevKey = useRef(key)
  const sameScreen = prevKey.current === key
  prevKey.current = key

  const stateKind = (location.state as { t?: NavKind } | null)?.t
  const kind: NavKind = sameScreen
    ? 'tab'
    : navType === 'POP' && prevPath.current !== location.pathname
      ? 'back'
      : stateKind && KINDS.includes(stateKind)
        ? stateKind
        : defaultKind(prevPath.current, location.pathname)
  prevPath.current = location.pathname

  const m = pageMotion(kind, reduced)
  // the GPU-layer hints (will-change, perspective) only while a transition runs. Kept on permanently they
  // made the club page's sticky Continue bar jump around and miss taps while scrolling on phones
  const [moving, setMoving] = useState(false)
  // overflow-x-clip: mid-transition the 3D page sticks out past the screen edges; on phones the browser would
  // grow the layout viewport to fit and leave the whole page scrolled sideways. clip (not hidden) keeps sticky bars.
  return (
    <div
      className={cn(
        'relative flex min-h-0 flex-1 flex-col overflow-x-clip',
        moving && '[perspective:1600px]',
      )}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={key}
          initial={m.initial}
          animate={m.animate}
          exit={m.exit}
          transition={m.transition}
          onAnimationStart={() => setMoving(true)}
          onAnimationComplete={() => setMoving(false)}
          className={cn('flex min-h-0 flex-1 flex-col', moving && 'will-change-transform')}
          style={{ transformOrigin: '50% 40%' }}
        >
          {outlet}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
