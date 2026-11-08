import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import type { ApiError } from '@/api/client'
import { Button, Field, Notice, PhoneInput, Segmented } from '@/components/ui'
import { Sheet } from '@/components/ui/Sheet'
import { useToast } from '@/components/ui/toast-context'
import { managerActions } from '@/features/manager/api'

export interface WalkInTarget {
  courtId: string
  courtNumber: number
  slotStart: string
  range: string
}

type Source = 'walk_in' | 'phone'

/** Walk-in / phone booking (BR-94): name, optional phone, source. */
export function WalkInSheet({ target, onClose }: { target: WalkInTarget | null; onClose: () => void }) {
  const qc = useQueryClient()
  const toast = useToast()
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [source, setSource] = useState<Source>('walk_in')
  const [touched, setTouched] = useState(false)
  const add = useMutation({
    mutationFn: () =>
      managerActions.walkIn({
        courtId: target!.courtId,
        slotStart: target!.slotStart,
        walkIn: { name: name.trim(), phone: phone ? `+973${phone}` : null },
        source,
      }),
    onSuccess: () => {
      toast(`Walk-in for ${name.trim()} added`)
      void qc.invalidateQueries({ queryKey: ['manager'] })
      void qc.invalidateQueries({ queryKey: ['availability'] })
      close()
    },
  })
  function close() {
    setName('')
    setPhone('')
    setSource('walk_in')
    setTouched(false)
    add.reset()
    onClose()
  }
  const nameError = touched && name.trim().length < 2 ? 'Enter a name (2 letters or more).' : undefined
  const phoneError = touched && phone && !/^\d{8}$/.test(phone) ? 'Bahrain numbers have 8 digits.' : undefined

  return (
    <Sheet
      open={target !== null}
      onOpenChange={(o) => !o && !add.isPending && close()}
      eyebrow={target ? `Court ${target.courtNumber} · ${target.range}` : undefined}
      title="Add a walk-in or phone booking"
    >
      <form
        noValidate
        className="flex flex-col gap-3.5"
        onSubmit={(e) => {
          e.preventDefault()
          setTouched(true)
          if (name.trim().length >= 2 && (!phone || /^\d{8}$/.test(phone))) add.mutate()
        }}
      >
        <Field
          label="Name"
          value={name}
          maxLength={60}
          autoComplete="off"
          onChange={(e) => setName(e.target.value)}
          error={nameError}
        />
        <PhoneInput
          label="Phone (optional)"
          value={phone}
          onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
          error={phoneError}
        />
        <div className="flex flex-col gap-1.5">
          <span aria-hidden="true" className="text-[13px] font-semibold">
            Source
          </span>
          <Segmented<Source>
            label="Source"
            value={source}
            onChange={setSource}
            options={[
              { value: 'walk_in', label: 'Walk-in' },
              { value: 'phone', label: 'Phone' },
            ]}
          />
        </div>
        {add.error && (
          <Notice tone="danger" role="alert">
            {(add.error as ApiError).message}
          </Notice>
        )}
        <Button type="submit" size="lg" loading={add.isPending}>
          Add to schedule
        </Button>
      </form>
    </Sheet>
  )
}
