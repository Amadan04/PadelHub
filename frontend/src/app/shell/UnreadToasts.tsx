import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { qk } from '@/api/keys'
import { useToast } from '@/components/ui/toast-context'
import { useUnread } from './useUnread'

/**
 * BR-72: a toast when polling finds a new unread notification. "A court just freed up" stays 8 s with a
 * Book now action; others 3.2 s. What was unread when the app opened is not toasted.
 */
export function UnreadToasts() {
  const unread = useUnread()
  const toast = useToast()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const qc = useQueryClient()
  const seen = useRef<string | null | undefined>(undefined)
  const latest = unread.data?.latest ?? null

  useEffect(() => {
    if (!unread.isSuccess) return
    const id = latest?.id ?? null
    if (seen.current === undefined) {
      seen.current = id // first load: no toast for old news
      return
    }
    if (!latest || id === seen.current) return
    seen.current = id
    void qc.invalidateQueries({ queryKey: qk.notifications })
    if (pathname === '/alerts') return // the list itself updates
    const path = latest.data?.path
    if (latest.type === 'slot_freed' && path) {
      toast({
        text: latest.title,
        duration: 'long',
        action: { label: 'Book now', onClick: () => navigate(path, { state: { t: 'rise' } }) },
      })
    } else {
      toast(latest.title)
    }
  }, [unread.isSuccess, latest, pathname, toast, navigate, qc])

  return null
}
