import { useRef, type KeyboardEvent } from 'react'

/**
 * WAI-ARIA radio group keyboard pattern for button-based radios: one tab stop (the checked item, else the first
 * enabled one); Arrow keys move to the next/previous enabled item, focus it and select it; Home/End jump.
 * `skip(i)` marks items arrows pass over (full slots, taken courts); they stay clickable.
 */
export function useRovingRadio(
  count: number,
  selected: number | null,
  onPick: (i: number) => void,
  skip: (i: number) => boolean,
) {
  const refs = useRef<Array<HTMLElement | null>>([])
  const firstOk = Array.from({ length: count }, (_, i) => i).find((i) => !skip(i)) ?? 0
  const stop = selected !== null && selected < count ? selected : firstOk

  const move = (from: number, dir: 1 | -1) => {
    for (let k = 1; k <= count; k++) {
      const i = (from + dir * k + count * k) % count
      if (!skip(i)) return i
    }
    return null
  }

  return (i: number) => ({
    ref: (el: HTMLElement | null) => {
      refs.current[i] = el
    },
    tabIndex: i === stop ? 0 : -1,
    onKeyDown: (e: KeyboardEvent) => {
      let next: number | null = null
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = move(i, 1)
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = move(i, -1)
      else if (e.key === 'Home') next = firstOk
      else if (e.key === 'End') next = move(0, -1)
      else return
      e.preventDefault()
      if (next === null) return
      refs.current[next]?.focus()
      onPick(next)
    },
  })
}
