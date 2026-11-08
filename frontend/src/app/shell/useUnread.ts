import { useQuery } from '@tanstack/react-query'
import { api } from '@/api/client'
import { qk, REFRESH } from '@/api/keys'
import { useAuth } from '@/auth/context'

export interface UnreadOut {
  count: number
  latest: {
    id: string
    type: string
    title: string
    body: string
    data?: { path?: string | null }
  } | null
}

/** Unread notifications, polled every 30 s while logged in (spec/06 data fetching). */
export function useUnread() {
  const { status } = useAuth()
  return useQuery({
    queryKey: qk.unread,
    queryFn: ({ signal }) => api<UnreadOut>('/notifications/unread-count', { signal }),
    enabled: status === 'authed',
    refetchInterval: REFRESH.unread,
  })
}
