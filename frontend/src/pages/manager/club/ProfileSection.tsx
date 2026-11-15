import { useState } from 'react'
import { Button, ChipButton, Field, Notice, PhoneInput } from '@/components/ui'
import { inputClass } from '@/components/ui/styles'
import { rejectionText } from '@/features/manager/api'
import { AMENITIES, GOVERNORATES, settingsApi, type ClubSettings } from '@/features/manager/settings'
import { cn } from '@/lib/cn'
import { SectionCard } from './parts'
import { errorText, useHoldWhileDirty, useSettings } from './context'

type Photo = { url: string; alt: string }

function initial(c: ClubSettings) {
  return {
    name: c.name,
    governorate: c.governorate,
    area: c.area,
    address: c.address,
    phone: (c.contact.phone ?? '').replace(/^\+973/, ''),
    email: c.contact.email ?? '',
    crNumber: c.crNumber ?? '',
    amenities: c.amenities,
    photos: c.photos,
  }
}

/** Profile: name, location, contact, amenities, photos, CR number (read-only once approved), resubmit. */
export function ProfileSection() {
  const { club, save } = useSettings()
  const [f, setF] = useState(() => initial(club))
  const [custom, setCustom] = useState('')
  const [saving, setSaving] = useState(false)
  const [resubmitting, setResubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [touched, setTouched] = useState(false)
  const base = initial(club)
  const dirty = JSON.stringify(f) !== JSON.stringify(base)
  useHoldWhileDirty(dirty)
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }))
  const crLocked = club.status === 'approved' || club.status === 'suspended'

  const errs = {
    name: f.name.trim().length < 2 ? 'Enter the club name.' : undefined,
    area: !f.area.trim() ? 'Enter the area.' : undefined,
    address: !f.address.trim() ? 'Enter the address.' : undefined,
    phone: f.phone && !/^\d{8}$/.test(f.phone) ? 'Bahrain numbers have 8 digits.' : undefined,
    email: f.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email) ? 'Enter a valid email.' : undefined,
    photos: f.photos.some((p) => !/^https:\/\//.test(p.url))
      ? 'Photo links must start with https://'
      : undefined,
  }
  const invalid = Object.values(errs).some(Boolean)

  async function onSave() {
    setTouched(true)
    if (invalid) return
    const body: Record<string, unknown> = { version: club.version }
    if (f.name !== base.name) body.name = f.name.trim()
    if (f.governorate !== base.governorate) body.governorate = f.governorate
    if (f.area !== base.area) body.area = f.area.trim()
    if (f.address !== base.address) body.address = f.address.trim()
    if (f.phone !== base.phone && f.phone) body.contactPhone = `+973${f.phone}`
    if (f.email !== base.email && f.email) body.contactEmail = f.email.trim()
    if (f.crNumber !== base.crNumber && !crLocked && f.crNumber) body.crNumber = f.crNumber.trim()
    if (JSON.stringify(f.amenities) !== JSON.stringify(base.amenities)) body.amenities = f.amenities
    if (JSON.stringify(f.photos) !== JSON.stringify(base.photos)) body.photos = f.photos
    setSaving(true)
    setError(null)
    try {
      await save(() => settingsApi.patch(body))
    } catch (e) {
      setError(errorText(e))
    } finally {
      setSaving(false)
    }
  }

  const options = [...new Set([...AMENITIES, ...f.amenities])]
  return (
    <SectionCard title="Profile" dirty={dirty} saving={saving} error={error} onSave={() => void onSave()}>
      {club.status === 'rejected' && (
        <Notice tone="danger" className="flex flex-col gap-3">
          <span>
            Changes needed: {rejectionText(club.rejection)}. Fix the details below, save, then resubmit.
          </span>
          <Button
            type="button"
            variant="secondary"
            className="self-start"
            loading={resubmitting}
            disabled={dirty}
            onClick={async () => {
              setResubmitting(true)
              setError(null)
              try {
                await save(() => settingsApi.resubmit(), { toast: 'Sent for review. We will let you know.' })
              } catch (e) {
                setError(errorText(e))
              } finally {
                setResubmitting(false)
              }
            }}
          >
            Resubmit for review
          </Button>
        </Notice>
      )}
      <div className="grid gap-3.5 desk:grid-cols-2">
        <Field
          label="Club name"
          value={f.name}
          maxLength={80}
          onChange={(e) => set('name', e.target.value)}
          error={touched ? errs.name : undefined}
        />
        <label className="flex flex-col gap-1.5 text-[13px] font-semibold" htmlFor="club-gov">
          Governorate
          <select
            id="club-gov"
            value={f.governorate}
            onChange={(e) => set('governorate', e.target.value as ClubSettings['governorate'])}
            className={inputClass}
          >
            {GOVERNORATES.map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
        </label>
        <Field
          label="Area"
          value={f.area}
          maxLength={60}
          onChange={(e) => set('area', e.target.value)}
          error={touched ? errs.area : undefined}
        />
        <Field
          label="Address"
          value={f.address}
          maxLength={200}
          onChange={(e) => set('address', e.target.value)}
          error={touched ? errs.address : undefined}
        />
        <PhoneInput
          label="Contact phone"
          value={f.phone}
          onChange={(e) => set('phone', e.target.value.replace(/\D/g, ''))}
          error={touched ? errs.phone : undefined}
        />
        <Field
          label="Contact email"
          type="email"
          value={f.email}
          onChange={(e) => set('email', e.target.value)}
          error={touched ? errs.email : undefined}
        />
        <Field
          label="CR number"
          value={f.crNumber}
          readOnly={crLocked}
          hint={crLocked ? "Can't change after approval. Contact PadelHub." : undefined}
          onChange={(e) => set('crNumber', e.target.value)}
        />
      </div>

      <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
        <legend className="mb-2 text-[13px] font-semibold">Amenities</legend>
        <div className="flex flex-wrap gap-2">
          {options.map((a) => {
            const on = f.amenities.includes(a)
            return (
              <ChipButton
                key={a}
                tone={on ? 'selected-ink' : 'neutral'}
                pressed={on}
                onClick={() =>
                  set('amenities', on ? f.amenities.filter((x) => x !== a) : [...f.amenities, a])
                }
                disabled={!on && f.amenities.length >= 12}
              >
                {a}
              </ChipButton>
            )
          })}
        </div>
        <div className="flex gap-2">
          <input
            aria-label="Custom amenity"
            placeholder="Add your own"
            value={custom}
            maxLength={30}
            onChange={(e) => setCustom(e.target.value)}
            className={cn(inputClass, 'max-w-[240px]')}
          />
          <Button
            type="button"
            variant="ghost"
            disabled={!custom.trim() || f.amenities.length >= 12}
            onClick={() => {
              const v = custom.trim()
              if (v && !f.amenities.includes(v)) set('amenities', [...f.amenities, v])
              setCustom('')
            }}
          >
            Add
          </Button>
        </div>
      </fieldset>

      <fieldset className="m-0 flex flex-col gap-2.5 border-0 p-0">
        <legend className="mb-2 text-[13px] font-semibold">Photos (up to 8 links)</legend>
        {f.photos.map((p: Photo, i) => (
          <div key={i} className="grid gap-2 desk:grid-cols-[2fr_1.4fr_auto] desk:items-end">
            <Field
              label={`Photo ${i + 1} link`}
              value={p.url}
              placeholder="https://…"
              onChange={(e) =>
                set(
                  'photos',
                  f.photos.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)),
                )
              }
            />
            <Field
              label={`Photo ${i + 1} description`}
              value={p.alt}
              maxLength={140}
              onChange={(e) =>
                set(
                  'photos',
                  f.photos.map((x, j) => (j === i ? { ...x, alt: e.target.value } : x)),
                )
              }
            />
            <Button
              type="button"
              variant="danger-text"
              onClick={() =>
                set(
                  'photos',
                  f.photos.filter((_, j) => j !== i),
                )
              }
            >
              Remove
            </Button>
          </div>
        ))}
        {touched && errs.photos && <p className="m-0 text-xs font-semibold text-danger">{errs.photos}</p>}
        {f.photos.length < 8 && (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="self-start"
            onClick={() => set('photos', [...f.photos, { url: '', alt: '' }])}
          >
            Add photo
          </Button>
        )}
      </fieldset>
    </SectionCard>
  )
}

/** Policies: cancellation deadline (hours) and booking horizon (days). */
export function PoliciesSection() {
  const { club, save } = useSettings()
  const [deadline, setDeadline] = useState(String(club.cancellationDeadlineHours))
  const [horizon, setHorizon] = useState(String(club.bookingHorizonDays))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const dErr = !/^\d+$/.test(deadline) || +deadline > 48 ? 'Between 0 and 48 hours.' : undefined
  const hErr = !/^\d+$/.test(horizon) || +horizon < 1 || +horizon > 60 ? 'Between 1 and 60 days.' : undefined
  const dirty =
    deadline !== String(club.cancellationDeadlineHours) || horizon !== String(club.bookingHorizonDays)
  useHoldWhileDirty(dirty)
  return (
    <SectionCard
      title="Policies"
      description="Players cancelling later than the deadline aren't refunded for card payments."
      dirty={dirty && !dErr && !hErr}
      saving={saving}
      error={error}
      onSave={async () => {
        setSaving(true)
        setError(null)
        try {
          await save(() =>
            settingsApi.patch({
              version: club.version,
              cancellationDeadlineHours: +deadline,
              bookingHorizonDays: +horizon,
            }),
          )
        } catch (e) {
          setError(errorText(e))
        } finally {
          setSaving(false)
        }
      }}
    >
      <div className="grid gap-3.5 desk:grid-cols-2">
        <Field
          label="Cancellation deadline (hours)"
          inputMode="numeric"
          value={deadline}
          onChange={(e) => setDeadline(e.target.value.replace(/\D/g, ''))}
          error={dErr}
          hint="Default 6"
        />
        <Field
          label="Booking horizon (days)"
          inputMode="numeric"
          value={horizon}
          onChange={(e) => setHorizon(e.target.value.replace(/\D/g, ''))}
          error={hErr}
          hint="Default 14"
        />
      </div>
    </SectionCard>
  )
}
