import { useState, type ReactNode } from 'react'
import { usePageTitle } from '@/app/usePageTitle'
import {
  Avatar,
  Bar,
  Button,
  Card,
  Chip,
  ChipButton,
  Display,
  Dot,
  EmptyState,
  Eyebrow,
  Field,
  KpiTile,
  Money,
  Notice,
  OwesChip,
  PhoneInput,
  Segmented,
  Skeleton,
  StarInput,
  Stars,
  StripedPlaceholder,
  TextArea,
  Code,
} from '@/components/ui'
import { CardInput } from '@/components/ui/CardInput'
import { Sheet } from '@/components/ui/Sheet'
import { useToast } from '@/components/ui/toast-context'
import { EMPTY_CARD } from '@/lib/card'
import { STAR_WORDS } from '@/lib/stars'

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="eyebrow m-0 text-muted">{title}</h2>
      <Card className="flex flex-col gap-4 p-5">{children}</Card>
    </section>
  )
}

const Row = ({ children }: { children: ReactNode }) => (
  <div className="flex flex-wrap items-center gap-2">{children}</div>
)

/**
 * /dev/ui: every primitive in every state, used to compare against design/PadelHub Padel Pro.dc.html at
 * 390×844 and 1280×760 and to run axe (dev and demo builds only).
 */
export default function UiGallery() {
  usePageTitle('UI kit')
  const toast = useToast()
  const [tab, setTab] = useState<'login' | 'register'>('login')
  const [time, setTime] = useState('22:00')
  const [stars, setStars] = useState(4)
  const [card, setCard] = useState(EMPTY_CARD)
  const [sheet, setSheet] = useState<'' | 'cancel' | 'race' | 'pay'>('')

  return (
    <div className="page flex flex-col gap-8" style={{ maxWidth: 1160 }}>
      <header className="flex flex-col gap-2">
        <Eyebrow tone="court" dot="court">
          Design system · Ball Lime
        </Eyebrow>
        <Display>UI kit</Display>
        <p className="lead m-0 text-muted">Tokens, type, controls, sheets and toasts, as built.</p>
      </header>

      <Section title="Type">
        <div className="t-hero">Book the court. Bring the four.</div>
        <div className="t-confirm">Locked in, Hussain.</div>
        <div className="t-h1">Find a court</div>
        <div className="t-club-h1">Saar Padel Club</div>
        <div className="t-section">Juffair Smash Arena</div>
        <div className="t-sheet">This slot was just taken.</div>
        <p className="lead m-0">Live free courts at clubs in all four governorates.</p>
        <p className="m-0">Body 15/1.5 Manrope. Everyone sees their exact share, down to the last fils.</p>
        <Row>
          <Eyebrow>1 · Pick a time</Eyebrow>
          <Code>PH-3XR8</Code>
          <Money fils={2625} />
        </Row>
      </Section>

      <Section title="Colour">
        <Row>
          {(
            [
              ['bg', 'bg-bg'],
              ['surface', 'bg-surface'],
              ['ink', 'bg-ink'],
              ['muted', 'bg-muted'],
              ['border', 'bg-border'],
              ['fill', 'bg-fill'],
              ['lime', 'bg-lime'],
              ['lime-tint', 'bg-lime-tint'],
              ['court', 'bg-court'],
              ['court-tint', 'bg-court-tint'],
              ['court-deep', 'bg-court-deep'],
              ['neutral-tint', 'bg-neutral-tint'],
              ['danger', 'bg-danger'],
            ] as const
          ).map(([name, cls]) => (
            <div key={name} className="flex w-24 flex-col gap-1">
              <div className={`h-12 rounded-control border border-border ${cls}`} />
              <span className="text-xs font-semibold">{name}</span>
            </div>
          ))}
        </Row>
      </Section>

      <Section title="Buttons">
        <Row>
          <Button>Start playing</Button>
          <Button variant="secondary">Share to WhatsApp</Button>
          <Button variant="dark">Continue</Button>
          <Button variant="ghost">I have an account</Button>
          <Button variant="danger">Yes, cancel it</Button>
          <Button variant="danger-text">Cancel booking</Button>
          <Button variant="link">View in My bookings</Button>
        </Row>
        <Row>
          <Button size="lg">Confirm booking · BHD 14.000</Button>
          <Button loading>Saving</Button>
          <Button disabled>Continue</Button>
          <Button size="sm" variant="ghost">
            Join waitlist
          </Button>
        </Row>
      </Section>

      <Section title="Chips">
        <Row>
          {['16:00', '17:30', '19:00', '20:30', '22:00', '23:30'].map((t) => (
            <ChipButton
              key={t}
              tone={time === t ? 'selected-ink' : 'neutral'}
              pressed={time === t}
              onClick={() => setTime(t)}
            >
              {t}
            </ChipButton>
          ))}
        </Row>
        <Row>
          <ChipButton tone="selected-lime" pressed>
            Court 2
          </ChipButton>
          <ChipButton tone="selected-court" pressed>
            Capital
          </ChipButton>
          <Chip tone="status-court">Active</Chip>
          <Chip tone="status-neutral">Cancelled</Chip>
          <Chip tone="danger">Late cancel</Chip>
          <Chip tone="selected-court" small>
            Paid
          </Chip>
          <OwesChip />
          <Chip tone="selected-lime">Hot</Chip>
        </Row>
      </Section>

      <Section title="Segmented">
        <Segmented
          label="Account"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'login', label: 'Log in' },
            { value: 'register', label: 'Register' },
          ]}
          className="max-w-sm"
        />
      </Section>

      <Section title="Fields">
        <div className="grid gap-4 desk:grid-cols-2">
          <Field label="Email" type="email" autoComplete="email" placeholder="you@example.com" />
          <Field label="Password" type="password" autoComplete="current-password" hint="8+ characters" />
          <PhoneInput label="Mobile number" placeholder="3312 4471" />
          <Field label="Club name" error="Enter your club's name." />
          <TextArea label="Your review" hint="Optional · 500 characters max" maxLength={500} />
        </div>
      </Section>

      <Section title="Card input">
        <div className="max-w-md">
          <CardInput value={card} onChange={setCard} />
        </div>
      </Section>

      <Section title="Stars, avatars, dots">
        <Row>
          <Stars value={4.6} />
          <span className="font-semibold">4.6</span>
          <span className="text-muted">(212)</span>
        </Row>
        <StarInput value={stars} onChange={setStars} />
        <div className="min-h-5 font-semibold">{STAR_WORDS[stars]}</div>
        <Row>
          <Avatar initials="HH" tone="court" size={38} label="Hussain Humood" />
          <Avatar initials="AH" />
          <Avatar initials="MN" tone="lime" />
          <Dot tone="lime" /> booked <Dot tone="court" /> checked in <Dot tone="ink" /> completed{' '}
          <Dot tone="danger" /> no-show <Dot tone="outline" /> empty
        </Row>
      </Section>

      <Section title="Notices, placeholders, empty and loading">
        <Notice tone="lime">
          You'll pay BHD 14.000 at the club. Your friends pay their share there too.
        </Notice>
        <Notice tone="court">Free cancellation until 6 hours before. You're well within it.</Notice>
        <Notice tone="danger">
          It's less than 6 hours to start. It'll be recorded as a late cancellation.
        </Notice>
        <Notice tone="neutral">Full at 22:00 · Nearest: 23:30 here or 22:00 at Riffa Rally House</Notice>
        <StripedPlaceholder label="Club photo" />
        <EmptyState title="All caught up" body="Invites, freed courts and reminders show up here." />
        <div className="flex flex-col gap-2">
          <Skeleton height={20} className="w-1/3" />
          <Skeleton height={14} className="w-2/3" />
          <Skeleton height={14} className="w-1/2" />
        </div>
      </Section>

      <Section title="KPIs and bars">
        <div className="grid grid-cols-2 gap-3 desk:grid-cols-4">
          <KpiTile label="Bookings today" value="11" />
          <KpiTile label="Revenue" value="BHD 142" delta="+12% vs last week" size={30} />
          <KpiTile label="Occupancy" value="78%" delta="+6% vs last week" size={30} />
          <KpiTile label="No-shows" value="1" />
        </div>
        <div className="flex h-40 items-end gap-2">
          {[3, 5, 8, 11, 9, 4].map((v, i) => (
            <div key={i} className="flex h-full flex-1 flex-col items-center gap-1">
              <Bar
                value={v}
                max={11}
                index={i}
                label={`${16 + i * 1.5}h: ${v} bookings`}
                tone={v === 11 ? 'lime' : 'court'}
              />
            </div>
          ))}
        </div>
        <Bar axis="x" value={82} max={100} label="Court 1: 82% occupied" />
      </Section>

      <Section title="Sheets and toasts">
        <Row>
          <Button variant="ghost" onClick={() => setSheet('cancel')}>
            Cancel sheet
          </Button>
          <Button variant="ghost" onClick={() => setSheet('race')}>
            Slot just taken
          </Button>
          <Button variant="ghost" onClick={() => setSheet('pay')}>
            Payment sheet
          </Button>
          <Button variant="ghost" onClick={() => toast('Cancelled. Slot released, waitlist notified.')}>
            Toast
          </Button>
          <Button
            variant="ghost"
            onClick={() =>
              toast({
                text: 'A court just freed up! Juffair · Court 2 · 22:00',
                duration: 'long',
                action: { label: 'Book it now', onClick: () => {} },
              })
            }
          >
            Toast with action
          </Button>
        </Row>
      </Section>

      <Sheet
        open={sheet === 'cancel'}
        onOpenChange={(o) => !o && setSheet('')}
        title="Cancel Juffair Smash Arena, today 19:00?"
      >
        <Notice tone="court">
          Free cancellation until 6 hours before. You're well within it. Card payments are refunded in full.
        </Notice>
        <p className="m-0 text-sm font-medium text-muted">
          Everyone on the booking and the slot's waitlist will be told.
        </p>
        <Button variant="danger" size="lg" onClick={() => setSheet('')}>
          Yes, cancel it
        </Button>
        <Button variant="ghost" size="lg" onClick={() => setSheet('')}>
          Keep my booking
        </Button>
      </Sheet>
      <Sheet
        open={sheet === 'race'}
        onOpenChange={(o) => !o && setSheet('')}
        eyebrow="Ah, so close"
        title="This slot was just taken."
        description="Someone confirmed Court 2 at 22:00 a moment before you. Nothing was charged. Here's the closest thing:"
      >
        <Button size="lg" onClick={() => setSheet('')}>
          Take 23:30 · BHD 11.500 instead
        </Button>
        <Button variant="ghost" size="lg" onClick={() => setSheet('')}>
          Join the 22:00 waitlist
        </Button>
      </Sheet>
      <Sheet
        open={sheet === 'pay'}
        onOpenChange={(o) => !o && setSheet('')}
        eyebrow="Payment"
        title="Pay your share"
      >
        <CardInput value={card} onChange={setCard} />
        <Button size="lg" onClick={() => setSheet('')}>
          Pay BHD 3.500
        </Button>
        <p className="m-0 text-xs text-muted">
          Test card 4242 4242 4242 4242. Simulated payment, no real charge.
        </p>
      </Sheet>
    </div>
  )
}
