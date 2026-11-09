import { render, screen } from '@testing-library/react'
import type { Booking, BookingPlayer } from '@/features/booking/types'
import { BookingCard } from './BookingCard'

const P = (p: Partial<BookingPlayer>): BookingPlayer => ({
  index: 0,
  userId: 'u1',
  name: 'Layla Test',
  initials: 'LT',
  role: 'booker',
  inviteStatus: 'accepted',
  share: '5.250',
  shareFils: 5250,
  paidFils: 0,
  owesFils: 0,
  paid: false,
  paidMethod: null,
  coveredByBooker: false,
  isMe: true,
  ...p,
})

const cancelled = {
  id: 'b1',
  code: 'PH-VAP9',
  club: { id: 'c1', slug: 'juffair', name: 'Juffair Smash Arena', area: 'Juffair', address: 'x' },
  court: { id: 'k3', number: 3, name: 'Court 3', type: 'indoor' },
  slotStart: '2099-11-09T16:00:00Z',
  slotEnd: '2099-11-09T17:30:00Z',
  businessDate: '2099-11-09',
  timeLabel: '19:00–20:30',
  status: 'cancelled',
  payMode: 'share_card',
  priceFils: 10500,
  myRole: 'booker',
  myIndex: 0,
  myShareFils: 5250,
  myOwesFils: 0,
  owedTotalFils: 0,
  canCancel: false,
  isLate: false,
  cancellationDeadlineHours: 6,
  lateCancellation: false,
  reviewable: false,
  reviewed: false,
  myRating: null,
  players: [
    P({ refundedFils: 5250 }),
    P({
      index: 1,
      userId: 'u2',
      name: 'Ali Hasan',
      initials: 'AH',
      role: 'invitee',
      inviteStatus: 'pending',
      isMe: false,
    }),
  ],
} as unknown as Booking

describe('BookingCard', () => {
  it('a cancelled booking shows the refund and never says anyone owes', () => {
    render(<BookingCard b={cancelled} onAction={() => undefined} />)
    expect(screen.getByText(/Refunded BHD 5\.250/)).toBeInTheDocument()
    expect(screen.queryByText(/owes/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/Still owed/)).not.toBeInTheDocument()
  })
})
