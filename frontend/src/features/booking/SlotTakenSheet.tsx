import { Button } from '@/components/ui'
import { Sheet } from '@/components/ui/Sheet'
import { formatBhd, parseBhd } from '@/lib/money'
import { hhmm } from '@/lib/time'
import type { Alternatives, AltSlot } from './api'

/**
 * "Slot just taken" (spec/07 sheets, BR-22): the race loser sees the nearest same-club slot, the waitlist
 * for the slot they lost, and the nearest other club. Nothing was charged (the booking transaction aborted).
 */
export function SlotTakenSheet({
  lost,
  alternatives,
  onTake,
  onWaitlist,
  onClose,
}: {
  lost: { courtNumber: number; start: string } | null
  alternatives: Alternatives | null
  onTake: (alt: AltSlot) => void
  onWaitlist: () => void
  onClose: () => void
}) {
  const t = lost ? hhmm(lost.start) : ''
  const same = alternatives?.sameClub[0]
  const other = alternatives?.otherClubs[0]
  return (
    <Sheet
      open={lost !== null}
      onOpenChange={(o) => !o && onClose()}
      eyebrow="Ah, so close"
      title="This slot was just taken."
      description={
        <>
          Someone confirmed Court {lost?.courtNumber} at {t} a moment before you. Nothing was charged.
          {same || other ? " Here's the closest thing:" : ''}
        </>
      }
    >
      <div className="flex flex-col gap-2.5">
        {same && (
          <Button size="lg" onClick={() => onTake(same)}>
            Take {hhmm(same.start)} · {formatBhd(parseBhd(same.price))} instead
          </Button>
        )}
        <Button size="lg" variant="ghost" onClick={onWaitlist}>
          Join the {t} waitlist
        </Button>
        {other && (
          <Button variant="link" className="self-center text-sm" onClick={() => onTake(other)}>
            or {hhmm(other.start)} at {other.name}
          </Button>
        )}
      </div>
    </Sheet>
  )
}
