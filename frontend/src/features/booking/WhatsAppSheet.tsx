import { useQuery } from '@tanstack/react-query'
import { api, type ApiError } from '@/api/client'
import { Button, Notice, Skeleton } from '@/components/ui'
import { Sheet } from '@/components/ui/Sheet'
import { useToast } from '@/components/ui/toast-context'

interface ShareOut {
  text: string
  url: string
  waUrl: string
}

/**
 * "Send it to the group" (spec/07 sheets): preview of the WhatsApp message from GET /bookings/{id}/share
 * (spec/05 message format), Open WhatsApp (wa.me, new tab) and Copy link.
 */
export function WhatsAppSheet({ bookingId, onClose }: { bookingId: string | null; onClose: () => void }) {
  const toast = useToast()
  const share = useQuery({
    queryKey: ['booking-share', bookingId],
    queryFn: ({ signal }) => api<ShareOut>(`/bookings/${bookingId}/share`, { signal }),
    enabled: bookingId !== null,
    staleTime: 5 * 60_000,
  })
  const copy = async () => {
    if (!share.data) return
    try {
      await navigator.clipboard.writeText(share.data.url)
      toast('Link copied')
    } catch {
      toast("Couldn't copy. Long-press the link to copy it.")
    }
  }

  return (
    <Sheet open={bookingId !== null} onOpenChange={(o) => !o && onClose()} title="Send it to the group">
      <div className="flex flex-col gap-3">
        {share.isPending && <Skeleton height={110} />}
        {share.isError && <Notice tone="danger">{(share.error as ApiError).message}</Notice>}
        {share.data && (
          <p className="m-0 rounded-[4px_16px_16px_4px] bg-court-tint p-3.5 text-sm leading-normal font-medium whitespace-pre-line">
            {share.data.text}
          </p>
        )}
        <Button
          size="lg"
          variant="secondary"
          disabled={!share.data}
          onClick={() => share.data && window.open(share.data.waUrl, '_blank', 'noopener,noreferrer')}
        >
          Open WhatsApp
        </Button>
        <Button size="lg" variant="ghost" disabled={!share.data} onClick={() => void copy()}>
          Copy link
        </Button>
      </div>
    </Sheet>
  )
}
