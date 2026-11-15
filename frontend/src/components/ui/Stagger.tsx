import { m as motion, useReducedMotionConfig } from 'framer-motion'
import type { ReactNode } from 'react'
import { listItemMotion } from '@/lib/motion'

/** List item that rises in with the 70 ms stagger (spec/06 `listItem`); a plain fade with reduced motion.
 * The delay is capped so long lists and "load more" pages don't trail. */
export function StaggerItem({
  i,
  children,
  className,
}: {
  i: number
  children: ReactNode
  className?: string
}) {
  const reduced = useReducedMotionConfig() ?? false
  return (
    <motion.div {...listItemMotion(Math.min(i, 8), reduced)} className={className}>
      {children}
    </motion.div>
  )
}
