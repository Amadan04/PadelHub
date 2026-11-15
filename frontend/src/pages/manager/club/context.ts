import { createContext, useContext, useEffect } from 'react'
import { ApiError } from '@/api/client'
import type { ClubSettings } from '@/features/manager/settings'

export interface Ctx {
  /** the settings the open form started from: held while it has unsaved edits, otherwise the latest */
  club: ClubSettings
  /** bumps when the latest version is loaded after a conflict, so sections reset their drafts */
  generation: number
  /** run a save; handles "Saved." toasts and VERSION_CONFLICT. Returns false when it failed. */
  save: (fn: () => Promise<unknown>, opts?: { toast?: string | false }) => Promise<boolean>
  /** keep showing this version (a form has unsaved edits), or null to follow the latest again */
  hold: (club: ClubSettings | null) => void
}

export const SettingsCtx = createContext<Ctx | null>(null)

export function useSettings(): Ctx {
  const v = useContext(SettingsCtx)
  if (!v) throw new Error('useSettings needs <SettingsProvider>')
  return v
}

/**
 * While `dirty`, a background refetch (window focus) must not replace the user's edits:
 * keep the version the form started from, so saving still gets VERSION_CONFLICT (BR-92).
 */
export function useHoldWhileDirty(dirty: boolean) {
  const { club, hold } = useSettings()
  useEffect(() => {
    hold(dirty ? club : null)
  }, [dirty, club, hold])
  useEffect(() => () => hold(null), [hold])
}

export function errorText(e: unknown): string {
  return e instanceof ApiError ? e.message : 'Something went wrong. Try again.'
}
