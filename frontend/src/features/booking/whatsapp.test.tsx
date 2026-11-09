import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ToastProvider } from '@/components/ui/Toast'
import { WhatsAppSheet } from './WhatsAppSheet'

const share = {
  text: 'Padel at Saar Padel Club\nCourt 3 · Sun 8 Nov · 22:00–23:30\nCourt paid by Hussain\nhttp://localhost:5173/b/PH-WYYG',
  url: 'http://localhost:5173/b/PH-WYYG',
  waUrl: 'https://wa.me/?text=Padel',
}

describe('WhatsApp sheet', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('previews the message, opens wa.me in a new tab and copies the link', async () => {
    const user = userEvent.setup()
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(new Response(JSON.stringify(share), { status: 200 }))),
    )
    const open = vi.fn()
    vi.stubGlobal('open', open)
    render(
      <QueryClientProvider client={new QueryClient()}>
        <ToastProvider>
          <WhatsAppSheet bookingId="b1" onClose={() => undefined} />
        </ToastProvider>
      </QueryClientProvider>,
    )
    expect(await screen.findByText(/Court paid by Hussain/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Open WhatsApp' }))
    expect(open).toHaveBeenCalledWith('https://wa.me/?text=Padel', '_blank', 'noopener,noreferrer')
    await user.click(screen.getByRole('button', { name: 'Copy link' }))
    expect(await navigator.clipboard.readText()).toBe(share.url)
    expect(await screen.findByText('Link copied')).toBeInTheDocument()
  })
})
