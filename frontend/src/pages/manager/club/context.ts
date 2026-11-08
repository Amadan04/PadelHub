import { createContext, useContext } from 'react'
import { ApiError } from '@/api/client'
import type { ClubSettings } from '@/features/manager/settings'

export interface Ctx {
  club: ClubSettings
  /** bumps when the latest version is loaded after a conflict, so sections reset their drafts */
  generation: number
  /** run a save; handles "Saved." toasts and VERSION_CONFLICT. Returns false when it failed. */
  save: (fn: () => Promise<unknown>, opts?: { toast?: string | false }) => Promise<boolean>
}

export const SettingsCtx = createContext<Ctx | null>(null)

export function useSettings(): Ctx {
  const v = useContext(SettingsCtx)
  if (!v) throw new Error('useSettings needs <SettingsProvider>')
  return v
}

export function errorText(e: unknown): string {
  return e instanceof ApiError ? e.message : 'Something went wrong. Try again.'
}
