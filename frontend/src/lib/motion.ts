/** Motion presets (spec/06-frontend.md#motion). Only transform / opacity / filter animate. */
import type { TargetAndTransition, Transition } from 'framer-motion'

export type NavKind = 'fwd' | 'back' | 'tab' | 'zoom' | 'rise' | 'flip'

const EASE_NAV = [0.2, 0.85, 0.2, 1] as const
const EASE_LIST = [0.2, 0.9, 0.25, 1] as const
export const FADE_S = 0.26

const FROM: Record<NavKind, string> = {
  fwd: 'perspective(1600px) translate3d(28%,0px,-280px) rotateY(-34deg)',
  back: 'perspective(1600px) translate3d(-28%,0px,-280px) rotateY(34deg)',
  tab: 'perspective(1600px) translateZ(-220px) rotateX(8deg)',
  zoom: 'perspective(1600px) translateZ(380px)',
  rise: 'perspective(1600px) translate3d(0px,22%,-220px) rotateX(30deg)',
  flip: 'perspective(1600px) rotateY(-96deg) scale(.86)',
}
const TO: Record<NavKind, string> = {
  fwd: 'perspective(1600px) translate3d(0%,0px,0px) rotateY(0deg)',
  back: 'perspective(1600px) translate3d(0%,0px,0px) rotateY(0deg)',
  tab: 'perspective(1600px) translateZ(0px) rotateX(0deg)',
  zoom: 'perspective(1600px) translateZ(0px)',
  rise: 'perspective(1600px) translate3d(0px,0%,0px) rotateX(0deg)',
  flip: 'perspective(1600px) rotateY(0deg) scale(1)',
}

export interface MotionProps {
  initial: TargetAndTransition
  animate: TargetAndTransition
  exit?: TargetAndTransition
  transition: Transition
}

export function pageMotion(kind: NavKind, reduced: boolean): MotionProps {
  if (reduced) {
    return {
      initial: { opacity: 0 },
      animate: { opacity: 1 },
      exit: { opacity: 0 },
      transition: { duration: FADE_S },
    }
  }
  return {
    initial: { transform: FROM[kind], opacity: 0, filter: 'blur(5px)' },
    animate: { transform: TO[kind], opacity: 1, filter: 'blur(0px)' },
    exit: { opacity: 0, transition: { duration: 0.12 } },
    transition:
      kind === 'flip' ? { duration: 0.95, ease: [0.17, 1.3, 0.35, 1] } : { duration: 0.64, ease: EASE_NAV },
  }
}

export function listItemMotion(i: number, reduced: boolean): MotionProps {
  if (reduced) return { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: FADE_S } }
  return {
    initial: { transform: 'perspective(900px) translateY(24px) rotateX(-18deg)', opacity: 0 },
    animate: { transform: 'perspective(900px) translateY(0px) rotateX(0deg)', opacity: 1 },
    transition: { duration: 0.52, delay: i * 0.07, ease: EASE_LIST },
  }
}

export function sheetMotion(reduced: boolean): MotionProps {
  if (reduced) {
    return {
      initial: { opacity: 0 },
      animate: { opacity: 1 },
      exit: { opacity: 0 },
      transition: { duration: FADE_S },
    }
  }
  return {
    initial: { transform: 'translateY(60%) rotateX(24deg) scale(.94)', opacity: 0 },
    animate: { transform: 'translateY(0%) rotateX(0deg) scale(1)', opacity: 1 },
    exit: {
      transform: 'translateY(30%) rotateX(0deg) scale(.98)',
      opacity: 0,
      transition: { duration: 0.18 },
    },
    transition: { duration: 0.48, ease: [0.2, 1.1, 0.3, 1] },
  }
}

export function toastMotion(reduced: boolean): MotionProps {
  if (reduced) {
    return {
      initial: { opacity: 0 },
      animate: { opacity: 1 },
      exit: { opacity: 0 },
      transition: { duration: FADE_S },
    }
  }
  return {
    initial: { transform: 'perspective(700px) translateY(-30px) rotateX(50deg)', opacity: 0 },
    animate: { transform: 'perspective(700px) translateY(0px) rotateX(0deg)', opacity: 1 },
    exit: { opacity: 0, transition: { duration: 0.18 } },
    transition: { duration: 0.46, ease: [0.2, 1.2, 0.3, 1] },
  }
}

export function barMotion(axis: 'x' | 'y', reduced: boolean, delay = 0): Partial<MotionProps> {
  if (reduced) return {}
  return axis === 'y'
    ? {
        initial: { scaleY: 0 },
        animate: { scaleY: 1 },
        transition: { duration: 0.7, delay, ease: EASE_LIST },
      }
    : {
        initial: { scaleX: 0 },
        animate: { scaleX: 1 },
        transition: { duration: 0.8, delay, ease: EASE_LIST },
      }
}

/** Deeper route = fwd, shallower = back (spec/06: defaults when navigation state gives no kind). */
export function defaultKind(from: string, to: string): NavKind {
  const depth = (p: string) => p.split('/').filter(Boolean).length
  return depth(to) >= depth(from) ? 'fwd' : 'back'
}
