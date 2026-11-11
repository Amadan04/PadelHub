/** API shapes shared across features (mirrors backend/app/models). Money is "12.000" strings. */

export type Role = 'player' | 'club_manager' | 'admin'

export interface ClubSummary {
  id: string
  name: string
  slug: string
  status: 'pending' | 'approved' | 'rejected' | 'suspended'
}

export interface User {
  id: string
  name: string
  username: string
  email: string
  phone: string | null
  role: Role
  status: 'active' | 'deactivated' | 'deleted'
  emailVerified: boolean
  clubId: string | null
  club: ClubSummary | null
  initials: string
  prefs: { emailNotifications?: boolean | null; reduceMotion?: boolean | null }
  /** when the profile picture last changed; null/absent = none (P-27) */
  avatarUpdatedAt?: string | null
}

export interface AuthResponse {
  user: User
  accessToken: string
}

export type Governorate = 'Capital' | 'Muharraq' | 'Northern' | 'Southern'

export interface RegisterBody {
  role: 'player' | 'club_manager'
  name: string
  username: string
  email: string
  /** +973XXXXXXXX */
  phone: string
  password: string
  acceptTerms?: boolean
  club?: {
    name: string
    governorate: Governorate
    area: string
    address: string
    contactPhone: string
    crNumber: string
  }
  inviteToken?: string
}
