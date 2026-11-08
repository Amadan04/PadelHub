import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { useRovingRadio } from './useRovingRadio'

function Group({ skip = [] as number[] }) {
  const [sel, setSel] = useState<number | null>(null)
  const radio = useRovingRadio(4, sel, setSel, (i) => skip.includes(i))
  return (
    <div role="radiogroup" aria-label="Court">
      {[0, 1, 2, 3].map((i) => (
        <button
          key={i}
          type="button"
          role="radio"
          aria-checked={sel === i}
          onClick={() => setSel(i)}
          {...radio(i)}
        >
          Court {i + 1}
        </button>
      ))}
    </div>
  )
}

describe('useRovingRadio', () => {
  it('has one tab stop and arrows select, skipping and wrapping', async () => {
    const user = userEvent.setup()
    render(
      <>
        <Group skip={[1]} />
        <button type="button">after</button>
      </>,
    )
    await user.tab()
    expect(screen.getByRole('radio', { name: 'Court 1' })).toHaveFocus()
    await user.keyboard('{ArrowRight}')
    const c3 = screen.getByRole('radio', { name: 'Court 3' })
    expect(c3).toHaveFocus()
    expect(c3).toHaveAttribute('aria-checked', 'true')
    await user.keyboard('{ArrowRight}{ArrowRight}')
    expect(screen.getByRole('radio', { name: 'Court 1' })).toHaveAttribute('aria-checked', 'true') // wrapped
    await user.keyboard('{ArrowLeft}')
    expect(screen.getByRole('radio', { name: 'Court 4' })).toHaveAttribute('aria-checked', 'true')
    await user.tab()
    expect(screen.getByRole('button', { name: 'after' })).toHaveFocus() // only one stop in the group
  })
})
