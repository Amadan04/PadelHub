import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { Avatar, Button, ChipButton, Field, KpiTile, Money, PhoneInput, Segmented, StarInput, Stars } from '.'

describe('Button', () => {
  it('is a real button with a 44px minimum target and busy state', async () => {
    const onClick = vi.fn()
    const { rerender } = render(<Button onClick={onClick}>Book</Button>)
    const btn = screen.getByRole('button', { name: 'Book' })
    expect(btn).toHaveAttribute('type', 'button')
    expect(btn.className).toContain('min-h-11')
    await userEvent.click(btn)
    expect(onClick).toHaveBeenCalledOnce()
    rerender(
      <Button onClick={onClick} loading>
        Book
      </Button>,
    )
    expect(screen.getByRole('button', { name: 'Book' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Book' })).toHaveAttribute('aria-busy', 'true')
    // the label stays in the accessibility tree while loading (axe: button-name)
    expect(screen.getByText('Book')).not.toHaveClass('invisible')
  })
})

describe('ChipButton', () => {
  it('exposes pressed state and marks lime selection with a check, not colour alone', () => {
    render(
      <ChipButton tone="selected-lime" pressed>
        Court 2
      </ChipButton>,
    )
    const chip = screen.getByRole('button', { name: /Court 2/ })
    expect(chip).toHaveAttribute('aria-pressed', 'true')
    expect(chip).toHaveTextContent('✓')
  })
})

describe('Segmented', () => {
  function Demo() {
    const [v, setV] = useState<'login' | 'register'>('login')
    return (
      <>
        <Segmented
          label="Account"
          value={v}
          onChange={setV}
          options={[
            { value: 'login', label: 'Log in' },
            { value: 'register', label: 'Register' },
          ]}
        />
        <output>{v}</output>
      </>
    )
  }
  it('switches with clicks and keeps one value selected', async () => {
    render(<Demo />)
    await userEvent.click(screen.getByRole('radio', { name: 'Register' }))
    expect(screen.getByText('register', { selector: 'output' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('radio', { name: 'Register' }))
    expect(screen.getByText('register', { selector: 'output' })).toBeInTheDocument()
  })
})

describe('Field', () => {
  it('links the label, hint and error', () => {
    const { rerender } = render(<Field label="Email" hint="We send a link" />)
    const input = screen.getByLabelText('Email')
    expect(input).toHaveAccessibleDescription('We send a link')
    rerender(<Field label="Email" error="Enter a valid email." />)
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByLabelText('Email')).toHaveAccessibleDescription('Enter a valid email.')
  })
  it('PhoneInput has a fixed +973 prefix and keeps an autofilled number to its 8 local digits', () => {
    const seen: string[] = []
    render(<PhoneInput label="Mobile number" onChange={(e) => seen.push(e.target.value)} />)
    const input = screen.getByLabelText('Mobile number')
    expect(input).toHaveAttribute('autocomplete', 'tel')
    fireEvent.change(input, { target: { value: '+973 3333 4444' } })
    expect(input).toHaveValue('33334444')
    expect(seen.at(-1)).toBe('33334444')
    expect(screen.getByText('+973')).toBeInTheDocument()
  })
})

describe('Stars', () => {
  it('display stars read as a number', () => {
    render(<Stars value={4.6} />)
    expect(screen.getByRole('img', { name: '4.6 out of 5 stars' })).toBeInTheDocument()
  })
  it('star input is a radio group with word labels', async () => {
    const onChange = vi.fn()
    render(<StarInput value={0} onChange={onChange} />)
    expect(screen.getByRole('radiogroup', { name: 'Your rating' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('radio', { name: '4 stars: Really good' }))
    expect(onChange).toHaveBeenCalledWith(4)
  })
})

describe('small pieces', () => {
  it('Money formats fils', () => {
    render(<Money fils={10500} />)
    expect(screen.getByText('BHD 10.500')).toBeInTheDocument()
  })
  it('Avatar is decorative unless labelled', () => {
    const { container, rerender } = render(<Avatar initials="HH" />)
    expect(container.firstChild).toHaveAttribute('aria-hidden', 'true')
    rerender(<Avatar initials="HH" label="Hussain Humood" />)
    expect(screen.getByRole('img', { name: 'Hussain Humood' })).toBeInTheDocument()
  })
  it('KpiTile shows label, value and delta', () => {
    render(<KpiTile label="Occupancy" value="78%" delta="+6% vs last week" />)
    expect(screen.getByText('78%')).toBeInTheDocument()
    expect(screen.getByText('+6% vs last week')).toBeInTheDocument()
  })
})
