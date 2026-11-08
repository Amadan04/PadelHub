import { useInfiniteQuery } from '@tanstack/react-query'
import { api, idempotencyKey } from '@/api/client'
import { qk } from '@/api/keys'
import type { Booking, PayMode } from '@/features/booking/types'

/** backend/app/api/v1/notifications.py NotificationOut */
export interface NotificationItem {
  id: string
  type: string
  title: string
  body: string
  data: { path?: string | null; invitationId?: string; bookingId?: string; [k: string]: unknown }
  actionState: 'pending' | 'accepted' | 'declined' | 'done' | null
  read: boolean
  createdAt: string
}

export interface NotificationPage {
  items: NotificationItem[]
  nextCursor: string | null
}

export interface InvitationSummary {
  bookingId: string
  code: string
  clubName: string
  clubSlug: string
  courtNumber: number | null
  whenLabel: string
  timeLabel: string
  bookerName: string
  payMode: PayMode
  share: string
  shareFils: number
  coveredByBooker: boolean
  inviteStatus: string
  invitationId: string | null
}

export function useNotifications() {
  return useInfiniteQuery({
    queryKey: qk.notifications,
    queryFn: ({ signal, pageParam }) =>
      api<NotificationPage>('/notifications', { signal, query: { cursor: pageParam } }),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
  })
}

export const alertActions = {
  read: (id: string) => api<void>(`/notifications/${id}/read`, { method: 'POST' }),
  readAll: () => api<void>('/notifications/read-all', { method: 'POST' }),
  invitation: (id: string) => api<InvitationSummary>(`/invitations/${id}`),
  accept: (id: string, payNow: boolean, cardToken?: string) =>
    api<Booking>(`/invitations/${id}/accept`, {
      method: 'POST',
      body: { payNow, ...(cardToken ? { cardToken } : {}) },
      headers: { 'Idempotency-Key': idempotencyKey() },
    }),
  decline: (id: string) => api<void>(`/invitations/${id}/decline`, { method: 'POST' }),
}
