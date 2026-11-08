import { render, screen } from '@testing-library/react'
import { App } from './App'

describe('App', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('shows the API status once health responds', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve({ status: 'ok' }) }),
    )
    render(<App />)
    expect(await screen.findByText('API: ok')).toBeInTheDocument()
  })

  it('shows unreachable when the API fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('down')))
    render(<App />)
    expect(await screen.findByText('API: unreachable')).toBeInTheDocument()
  })
})
