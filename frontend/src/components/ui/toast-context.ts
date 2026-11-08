import { createContext, useContext } from 'react'

export interface ToastInput {
  text: string
  action?: { label: string; onClick: () => void }
  /** "long" = 8 s (court freed); default 3.2 s */
  duration?: 'short' | 'long'
}

export interface ToastState extends ToastInput {
  id: number
}

export const ToastCtx = createContext<((t: ToastInput | string) => void) | null>(null)

export function useToast(): (t: ToastInput | string) => void {
  const fn = useContext(ToastCtx)
  if (!fn) throw new Error('useToast needs <ToastProvider>')
  return fn
}
