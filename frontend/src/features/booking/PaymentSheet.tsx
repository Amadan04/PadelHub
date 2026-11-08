import { useState, type FormEvent } from 'react'
import type { ApiError } from '@/api/client'
import { Button, Notice } from '@/components/ui'
import { CardInput } from '@/components/ui/CardInput'
import { Sheet } from '@/components/ui/Sheet'
import { EMPTY_CARD, validateCard, type CardValue } from '@/lib/card'
import { formatBhd } from '@/lib/money'
import { tokenizeCard } from './api'

const DEMO = import.meta.env.VITE_DEMO_MODE === 'true'

/**
 * Payment sheet (spec/07): validates the card client-side (Luhn, expiry, CVC), tokenizes it, then hands the
 * token to `onPay`. A CARD_DECLINED / CARD_INVALID from either step keeps the sheet open with the message;
 * anything else is the caller's to show (it closes the sheet). Card data lives only in this form's state.
 */
export function PaymentSheet({
  open,
  amountFils,
  onClose,
  onPay,
}: {
  open: boolean
  amountFils: number
  onClose: () => void
  /** resolves when done; rejects with ApiError */
  onPay: (token: string) => Promise<unknown>
}) {
  const [card, setCard] = useState<CardValue>(EMPTY_CARD)
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const amount = formatBhd(amountFils)

  const reset = () => {
    setCard(EMPTY_CARD)
    setTried(false)
    setError(null)
    setBusy(false)
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setTried(true)
    setError(null)
    if (Object.keys(validateCard(card)).length) return
    setBusy(true)
    try {
      const tok = await tokenizeCard(card)
      await onPay(tok.token)
      reset()
    } catch (err) {
      const ae = err as ApiError
      setBusy(false)
      if (ae.code === 'CARD_DECLINED') setError('Your card was declined. Try another card.')
      else if (ae.code === 'CARD_INVALID') setError(ae.message || 'Check the card details and try again.')
      else {
        reset()
        onClose()
      }
    }
  }

  return (
    <Sheet
      open={open}
      onOpenChange={(o) => {
        if (!o && !busy) {
          reset()
          onClose()
        }
      }}
      eyebrow="Card · secure test payment"
      title={`Pay ${amount}`}
    >
      <form noValidate onSubmit={(e) => void submit(e)} className="flex flex-col gap-4">
        <CardInput value={card} onChange={setCard} showErrors={tried} />
        <p className="m-0 text-xs font-medium text-muted">
          {DEMO
            ? 'This is a simulated payment for the course demo. Use 4242 4242 4242 4242, any future date, any CVC.'
            : 'Test mode: no real money is charged.'}
        </p>
        {error && (
          <Notice tone="danger" role="alert">
            {error}
          </Notice>
        )}
        <Button type="submit" size="lg" loading={busy}>
          {busy ? 'Paying…' : `Pay ${amount}`}
        </Button>
        <Button
          type="button"
          size="lg"
          variant="ghost"
          disabled={busy}
          onClick={() => {
            reset()
            onClose()
          }}
        >
          Cancel
        </Button>
      </form>
    </Sheet>
  )
}
