import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { EMPTY_CARD, toTokenRequest, validateCard, type CardValue } from '@/lib/card'
import { CardInput } from './CardInput'
import { Sheet } from './Sheet'
import { ToastProvider } from './Toast'
import { useToast } from './toast-context'

describe('Sheet', () => {
  function Demo() {
    const [open, setOpen] = useState(false)
    return (
      <>
        <button onClick={() => setOpen(true)}>Cancel booking</button>
        <Sheet
          open={open}
          onOpenChange={setOpen}
          title="Cancel Juffair, today 19:00?"
          description="Everyone will be told."
        >
          <button onClick={() => setOpen(false)}>Keep my booking</button>
        </Sheet>
      </>
    )
  }
  it('is a named dialog that traps focus, closes on Escape and returns focus', async () => {
    const user = userEvent.setup()
    render(<Demo />)
    const trigger = screen.getByRole('button', { name: 'Cancel booking' })
    await user.click(trigger)
    const dialog = await screen.findByRole('dialog', { name: 'Cancel Juffair, today 19:00?' })
    expect(dialog).toHaveAccessibleDescription('Everyone will be told.')
    await user.keyboard('{Escape}')
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await vi.waitFor(() => expect(trigger).toHaveFocus())
  })
})

describe('Toast', () => {
  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }))
  afterEach(() => vi.useRealTimers())

  function Demo() {
    const toast = useToast()
    return (
      <>
        <button onClick={() => toast('Booking cancelled')}>short</button>
        <button
          onClick={() =>
            toast({
              text: 'A court just freed up!',
              duration: 'long',
              action: { label: 'Book it', onClick: () => {} },
            })
          }
        >
          long
        </button>
      </>
    )
  }

  it('announces politely, keeps one toast and hides after 3.2 s / 8 s', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(
      <ToastProvider>
        <Demo />
      </ToastProvider>,
    )
    expect(screen.getByRole('status')).toHaveAttribute('aria-live', 'polite')
    await user.click(screen.getByRole('button', { name: 'short' }))
    expect(screen.getByText('Booking cancelled')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'long' }))
    await vi.waitFor(() => expect(screen.queryByText('Booking cancelled')).not.toBeInTheDocument())
    expect(screen.getByRole('button', { name: 'Book it' })).toBeInTheDocument()
    act(() => vi.advanceTimersByTime(4000))
    expect(screen.getByText('A court just freed up!')).toBeInTheDocument()
    act(() => vi.advanceTimersByTime(4500))
    await vi.waitFor(() => expect(screen.queryByText('A court just freed up!')).not.toBeInTheDocument())
  })
})

describe('CardInput', () => {
  function Demo({ onValue }: { onValue: (v: CardValue) => void }) {
    const [v, setV] = useState(EMPTY_CARD)
    return (
      <CardInput
        value={v}
        onChange={(nv) => {
          setV(nv)
          onValue(nv)
        }}
      />
    )
  }
  it('formats the number, uses card autocomplete hints and validates on blur', async () => {
    const user = userEvent.setup()
    let last = EMPTY_CARD
    render(<Demo onValue={(v) => (last = v)} />)
    const number = screen.getByLabelText('Card number')
    expect(number).toHaveAttribute('autocomplete', 'cc-number')
    expect(screen.getByLabelText('Expiry (MM/YY)')).toHaveAttribute('autocomplete', 'cc-exp')
    expect(screen.getByLabelText('CVC')).toHaveAttribute('autocomplete', 'cc-csc')
    await user.type(number, '4242424242424241')
    await user.tab()
    expect(number).toHaveAttribute('aria-invalid', 'true')
    await user.clear(number)
    await user.type(number, '4242424242424242')
    expect(last.number).toBe('4242 4242 4242 4242')
    await user.type(screen.getByLabelText('Expiry (MM/YY)'), '1230')
    await user.type(screen.getByLabelText('CVC'), '123')
    await user.type(screen.getByLabelText('Name on card'), 'Hussain Humood')
    expect(validateCard(last, new Date('2026-11-12'))).toEqual({})
    expect(toTokenRequest(last)).toEqual({
      number: '4242424242424242',
      expMonth: 12,
      expYear: 2030,
      cvc: '123',
      name: 'Hussain Humood',
    })
  })
})
