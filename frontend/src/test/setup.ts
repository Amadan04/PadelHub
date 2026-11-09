import '@testing-library/jest-dom/vitest'
import { configure } from '@testing-library/react'

// lazy routes and jsdom are slow on a loaded machine; findBy* waits up to 4 s instead of 1 s
configure({ asyncUtilTimeout: 4000 })

/** jsdom has no matchMedia. Tests set the viewport with `setViewport(width)`. */
let viewportWidth = 390

export function setViewport(width: number): void {
  viewportWidth = width
}

function matches(query: string): boolean {
  const min = /min-width:\s*(\d+)px/.exec(query)
  if (min) return viewportWidth >= Number(min[1])
  if (query.includes('prefers-reduced-motion: reduce')) return false
  return false
}

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query: string) => ({
    get matches() {
      return matches(query)
    },
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }),
})

// jsdom has no ResizeObserver; Radix (radio groups, sizes) only needs it to exist
if (!('ResizeObserver' in globalThis)) {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver
}
