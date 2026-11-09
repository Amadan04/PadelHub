/** Booking shapes (backend/app/models/bookings.py). */
export interface BookingPlayer {
  index: number
  userId: string | null
  name: string
  initials: string
  role: 'booker' | 'invitee'
  inviteStatus: 'accepted' | 'pending' | 'declined' | 'expired'
  share: string
  shareFils: number
  paidFils: number
  owesFils: number
  paid: boolean
  paidMethod: 'card' | 'cash' | null
  coveredByBooker: boolean
  /** card money given back to this player when the booking was cancelled */
  refundedFils?: number
  isMe: boolean
  phone?: string | null
}

export type PayMode = 'full_card' | 'share_card' | 'at_club'

export interface Booking {
  id: string
  code: string
  club: { id: string; slug: string; name: string; area: string; address: string }
  court: { id: string; number: number; name: string; type: string }
  slotStart: string
  slotEnd: string
  businessDate: string
  whenLabel: string
  timeLabel: string
  status: 'confirmed' | 'cancelled' | 'completed' | 'no_show'
  checkedIn: boolean
  price: string
  priceFils: number
  payMode: PayMode
  source: string
  players: BookingPlayer[]
  myRole: 'booker' | 'invitee' | 'manager' | 'admin' | 'none'
  myIndex: number | null
  myShareFils: number
  myOwesFils: number
  owedTotalFils: number
  canCancel: boolean
  isLate: boolean
  refundPreviewFils: number
  cancellationDeadlineHours: number
  lateCancellation: boolean | null
  cancelledByRole: string | null
  createdAt: string
  reviewable: boolean
  reviewed: boolean
  myRating: number | null
}

export interface BookingPage {
  items: Booking[]
  nextCursor: string | null
}
