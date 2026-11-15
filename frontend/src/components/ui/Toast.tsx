import { AnimatePresence, m as motion, useReducedMotionConfig } from 'framer-motion'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { toastMotion } from '@/lib/motion'
import { ToastCtx, type ToastInput, type ToastState } from './toast-context'

/**
 * One toast at a time, newest wins. Top centre, court-deep with a lime dot (as designed), role="status",
 * pauses while hovered or focused, 3.2 s or 8 s.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastState | null>(null)
  const [paused, setPaused] = useState(false)
  const seq = useRef(0)
  const reduced = useReducedMotionConfig() ?? false

  const show = useCallback((t: ToastInput | string) => {
    seq.current += 1
    setPaused(false)
    setToast({ ...(typeof t === 'string' ? { text: t } : t), id: seq.current })
  }, [])

  useEffect(() => {
    if (!toast || paused) return
    const ms = toast.duration === 'long' ? 8000 : 3200
    const timer = window.setTimeout(() => setToast((cur) => (cur?.id === toast.id ? null : cur)), ms)
    return () => window.clearTimeout(timer)
  }, [toast, paused])

  const value = useMemo(() => show, [show])
  const m = toastMotion(reduced)

  return (
    <ToastCtx.Provider value={value}>
      {children}
      <div
        role="status"
        aria-live="polite"
        // overflow-x-clip: the toast's 3D tilt-in must never widen the page (mobile browsers grow the layout
        // viewport to fit it, and the whole page then scrolls sideways)
        className="pointer-events-none fixed inset-x-0 top-[clamp(58px,9svh,84px)] z-[60] flex justify-center overflow-x-clip px-[14px]"
      >
        <AnimatePresence>
          {toast && (
            <motion.div
              key={toast.id}
              {...m}
              onMouseEnter={() => setPaused(true)}
              onMouseLeave={() => setPaused(false)}
              onFocus={() => setPaused(true)}
              onBlur={() => setPaused(false)}
              className="pointer-events-auto flex max-w-[min(520px,100%)] min-w-0 items-center gap-3 rounded-card bg-court-deep py-3 pr-3 pl-[18px] text-white shadow-toast"
            >
              <span aria-hidden="true" className="size-[9px] flex-none rounded-full bg-lime" />
              <span className="min-w-0 flex-1 text-sm leading-[1.35] font-semibold break-words">
                {toast.text}
              </span>
              {toast.action && (
                <button
                  type="button"
                  onClick={() => {
                    toast.action?.onClick()
                    setToast(null)
                  }}
                  className="min-h-10 flex-none rounded-control bg-lime px-4 py-2.5 text-sm font-semibold text-ink"
                >
                  {toast.action.label}
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  )
}
