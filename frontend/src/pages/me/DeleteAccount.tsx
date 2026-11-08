import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api, setAccessToken, type ApiError } from '@/api/client'
import { useAuth } from '@/auth/context'
import { Button, Field, Notice } from '@/components/ui'
import { Sheet } from '@/components/ui/Sheet'
import { useToast } from '@/components/ui/toast-context'

/**
 * Delete account (NFR11, BR-112), players only. Blocked while they book upcoming games: the sheet says how many
 * and links to My bookings. Otherwise the account is anonymised and the session ends.
 */
export function DeleteAccount() {
  const { logout } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<{ text: string; upcoming?: number } | null>(null)

  const close = () => {
    setOpen(false)
    setPassword('')
    setError(null)
  }
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!password) return setError({ text: 'Enter your password to confirm.' })
    setBusy(true)
    setError(null)
    try {
      await api<void>('/me', { method: 'DELETE', body: { password } })
      setAccessToken(null)
      await logout().catch(() => undefined)
      toast('Your account was deleted.')
      navigate('/', { replace: true })
    } catch (err) {
      const ae = err as ApiError
      setError(
        ae.code === 'HAS_UPCOMING_BOOKINGS'
          ? { text: ae.message, upcoming: Number(ae.details.count) }
          : { text: ae.fieldErrors.password ?? ae.message },
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <section
        aria-label="Delete account"
        className="flex flex-col gap-2 rounded-card border border-border bg-surface p-[18px]"
      >
        <h2 className="t-section m-0">Delete account</h2>
        <p className="m-0 text-sm font-medium text-muted">
          Removes your name, email, phone and password. Your past games and reviews stay, shown as "Former
          player".
        </p>
        <Button variant="danger" className="self-start" onClick={() => setOpen(true)}>
          Delete my account
        </Button>
      </section>
      <Sheet
        open={open}
        onOpenChange={(o) => !o && !busy && close()}
        title="Delete your account?"
        description="This can't be undone. You can't delete it while you're the booker of an upcoming game: cancel those first (normal cancellation rules apply)."
      >
        <form noValidate onSubmit={(e) => void submit(e)} className="flex flex-col gap-3">
          <Field
            label="Your password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {error && (
            <Notice tone="danger" role="alert">
              {error.text}
              {error.upcoming ? (
                <>
                  {' '}
                  <Link to="/bookings" className="underline" onClick={close}>
                    Go to My bookings
                  </Link>
                </>
              ) : null}
            </Notice>
          )}
          <Button type="submit" size="lg" variant="danger" loading={busy}>
            Delete my account
          </Button>
          <Button size="lg" variant="ghost" onClick={close} disabled={busy}>
            Keep my account
          </Button>
        </form>
      </Sheet>
    </>
  )
}
