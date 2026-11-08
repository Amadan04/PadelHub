import * as RadioGroup from '@radix-ui/react-radio-group'
import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { api, type ApiError } from '@/api/client'
import { Button, Notice, TextArea } from '@/components/ui'
import { Sheet } from '@/components/ui/Sheet'
import { useToast } from '@/components/ui/toast-context'
import { cn } from '@/lib/cn'

const REASONS = [
  ['offensive', 'Offensive or abusive'],
  ['spam', 'Spam or advertising'],
  ['not_about_club', 'Not about this club'],
  ['other', 'Something else'],
] as const
type Reason = (typeof REASONS)[number][0]

/** BR-83: report a review once with a reason; "Something else" needs a note. Admins see it in their queue. */
export function ReportReviewSheet({ reviewId, onClose }: { reviewId: string | null; onClose: () => void }) {
  const toast = useToast()
  const [reason, setReason] = useState<Reason | ''>('')
  const [note, setNote] = useState('')
  const reset = () => {
    setReason('')
    setNote('')
    m.reset()
  }
  const m = useMutation({
    mutationFn: () =>
      api<void>(`/reviews/${reviewId}/report`, {
        method: 'POST',
        body: { reason, note: note.trim() || null },
      }),
    onSuccess: () => {
      toast('Thanks. A PadelHub admin will take a look.')
      reset()
      onClose()
    },
  })
  const needNote = reason === 'other' && !note.trim()
  const err = m.error as ApiError | null
  return (
    <Sheet
      open={reviewId !== null}
      onOpenChange={(o) => !o && (reset(), onClose())}
      title="Report this review"
      description="Tell us what's wrong. The author isn't told who reported it."
    >
      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault()
          if (reason && !needNote) m.mutate()
        }}
      >
        <RadioGroup.Root
          aria-label="Reason"
          value={reason}
          onValueChange={(v) => setReason(v as Reason)}
          className="flex flex-col gap-2"
        >
          {REASONS.map(([v, label]) => (
            <RadioGroup.Item
              key={v}
              value={v}
              className={cn(
                'flex min-h-11 items-center gap-3 rounded-control border px-3 text-left text-sm font-semibold',
                reason === v ? 'border-court bg-court-tint' : 'border-border bg-surface',
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  'grid size-[18px] place-items-center rounded-full border-2',
                  reason === v ? 'border-court' : 'border-border-strong',
                )}
              >
                <RadioGroup.Indicator className="size-2 rounded-full bg-court" />
              </span>
              {label}
            </RadioGroup.Item>
          ))}
        </RadioGroup.Root>
        <TextArea
          label={reason === 'other' ? 'What happened?' : 'Anything to add? (optional)'}
          maxLength={300}
          rows={3}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
        {err && (
          <Notice tone="danger" role="alert">
            {err.code === 'DUPLICATE' ? "You've already reported this review." : err.message}
          </Notice>
        )}
        <Button type="submit" size="lg" variant="danger" disabled={!reason || needNote} loading={m.isPending}>
          Report review
        </Button>
      </form>
    </Sheet>
  )
}
