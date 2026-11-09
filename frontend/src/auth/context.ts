import { createContext, useContext } from 'react'
import type { RegisterBody, Role, User } from '@/api/types'

export interface AuthState {
  user: User | null
  status: 'loading' | 'authed' | 'guest'
  login: (identifier: string, password: string) => Promise<User>
  register: (body: RegisterBody) => Promise<User>
  logout: () => Promise<void>
  setUser: (u: User) => void
  refresh: () => Promise<string | null>
}

export const AuthCtx = createContext<AuthState | null>(null)

export function useAuth(): AuthState {
  const v = useContext(AuthCtx)
  if (!v) throw new Error('useAuth needs <AuthProvider>')
  return v
}

/** Where each role lands after logging in. */
export function homeFor(role: Role | undefined): string {
  if (role === 'club_manager') return '/manager'
  if (role === 'admin') return '/admin'
  return '/play'
}

export const ROLE_LABEL: Record<Role, string> = {
  player: 'Player',
  club_manager: 'Club manager',
  admin: 'Administrator',
}
