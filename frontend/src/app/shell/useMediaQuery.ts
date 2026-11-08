import { useSyncExternalStore } from 'react'

function subscribe(query: string) {
  return (cb: () => void) => {
    const mq = window.matchMedia(query)
    mq.addEventListener('change', cb)
    return () => mq.removeEventListener('change', cb)
  }
}

export function useMediaQuery(query: string, serverDefault = false): boolean {
  return useSyncExternalStore(
    subscribe(query),
    () => window.matchMedia(query).matches,
    () => serverDefault,
  )
}

/** The one layout switch, as designed: ≥ 900 px is desktop. */
export function useIsDesktop(): boolean {
  return useMediaQuery('(min-width: 900px)')
}
