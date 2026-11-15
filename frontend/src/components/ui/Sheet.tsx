import * as Dialog from '@radix-ui/react-dialog'
import { AnimatePresence, m as motion, useReducedMotionConfig } from 'framer-motion'
import { useRef, type ReactNode } from 'react'
import { sheetMotion } from '@/lib/motion'
import { cn } from '@/lib/cn'

/**
 * Bottom sheet (max 500, radius 6, scrim). Radix Dialog gives the focus trap, Escape, scrim click to close and
 * focus return; the title is required so the dialog is always named.
 */
export function Sheet({
  open,
  onOpenChange,
  title,
  eyebrow,
  description,
  children,
  className,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: ReactNode
  eyebrow?: ReactNode
  description?: ReactNode
  children?: ReactNode
  className?: string
}) {
  const reduced = useReducedMotionConfig() ?? false
  const m = sheetMotion(reduced)
  // Radix only returns focus to its own <Dialog.Trigger>; our sheets open from any control, so remember it.
  const opener = useRef<HTMLElement | null>(null)
  const wasOpen = useRef(false)
  if (open && !wasOpen.current && typeof document !== 'undefined') {
    opener.current = document.activeElement as HTMLElement | null
  }
  wasOpen.current = open
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div
                className="fixed inset-0 z-40 bg-scrim"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reduced ? 0.26 : 0.2 }}
              />
            </Dialog.Overlay>
            <div className="pointer-events-none fixed inset-0 z-50 flex items-end justify-center p-3 [perspective:1200px] desk:items-center">
              <Dialog.Content
                asChild
                forceMount
                onCloseAutoFocus={(e) => {
                  e.preventDefault()
                  opener.current?.focus()
                }}
              >
                <motion.div
                  {...m}
                  className={cn(
                    'pointer-events-auto flex max-h-[calc(100svh-24px)] w-full max-w-sheet flex-col gap-[14px] overflow-y-auto',
                    'rounded-card bg-surface p-[22px] shadow-sheet outline-none',
                    className,
                  )}
                >
                  {eyebrow && <div className="eyebrow text-court">{eyebrow}</div>}
                  <Dialog.Title className="t-sheet m-0">{title}</Dialog.Title>
                  {description ? (
                    <Dialog.Description className="m-0 text-[15px] leading-normal font-medium text-muted">
                      {description}
                    </Dialog.Description>
                  ) : (
                    <Dialog.Description className="sr-only">
                      {typeof title === 'string' ? title : 'Dialog'}
                    </Dialog.Description>
                  )}
                  {children}
                </motion.div>
              </Dialog.Content>
            </div>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  )
}

export const SheetClose = Dialog.Close
