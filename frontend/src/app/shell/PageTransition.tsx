import { AnimatePresence, motion, useReducedMotionConfig } from 'framer-motion'
import { useRef } from 'react'
import { useLocation, useMatches, useNavigationType, useOutlet } from 'react-router-dom'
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
  // overflow-x-clip: mid-transition the 3D page sticks out past the screen edges; on phones the browser would
  // grow the layout viewport to fit and leave the whole page scrolled sideways. clip (not hidden) keeps sticky bars.
  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-x-clip [perspective:1600px]">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={key}
          initial={m.initial}
          animate={m.animate}
          exit={m.exit}
          transition={m.transition}
          className="flex min-h-0 flex-1 flex-col will-change-transform"
          style={{ transformOrigin: '50% 40%' }}
        >
          {outlet}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
