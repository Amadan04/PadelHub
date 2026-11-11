import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { z } from 'zod'
import { api, type ApiError } from '@/api/client'
import type { User } from '@/api/types'
import { usePageTitle } from '@/app/usePageTitle'
import { useAuth } from '@/auth/context'
import { Button, Field, Notice, PasswordStrength } from '@/components/ui'
import { passwordProblem } from '@/lib/password'
import { useToast } from '@/components/ui/toast-context'
import { AuthCard } from './AuthCard'

function ExpiredPanel({ action }: { action: React.ReactNode }) {
  return (
    <section className="flex flex-col items-start gap-3 rounded-card bg-court-deep p-6 text-white">
      <h2 className="t-section m-0">This link has expired</h2>
      <p className="m-0 text-white/85">Links work once and expire after a while. Get a fresh one below.</p>
      {action}
    </section>
  )
}

/** Forgot password: always the same success panel (no account enumeration). */
export function ForgotPassword() {
  usePageTitle('Reset your password')
  const [sent, setSent] = useState(false)
  const form = useForm<{ email: string }>({
    resolver: zodResolver(z.object({ email: z.string().trim().email('Enter a valid email.') })),
  })
  const go = async ({ email }: { email: string }) => {
    try {
      await api<void>('/auth/forgot-password', { method: 'POST', body: { email }, noRefresh: true })
    } catch {
      /* same answer either way */
    }
    setSent(true)
  }
  return (
    <AuthCard
      title="Reset your password"
      sub="Enter your email and we'll send a link. It works once and expires in 30 minutes."
    >
      {sent ? (
        <Notice tone="lime" role="status">
          If that email has an account, a link is on its way.
        </Notice>
      ) : (
        <form className="flex flex-col gap-[18px]" noValidate onSubmit={form.handleSubmit(go)}>
          <Field
            label="Email"
            type="email"
            autoComplete="email"
            error={form.formState.errors.email?.message}
            {...form.register('email')}
          />
          <Button type="submit" size="lg" loading={form.formState.isSubmitting}>
            Send link
          </Button>
        </form>
      )}
      <Link to="/login" className="text-sm font-semibold text-court">
        ← Back to log in
      </Link>
    </AuthCard>
  )
}

const resetSchema = z
  .object({
    password: z.string().superRefine((pw, ctx) => {
      const problem = passwordProblem(pw)
      if (problem) ctx.addIssue({ code: 'custom', message: problem })
    }),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { path: ['confirm'], message: "The passwords don't match." })

export function ResetPassword() {
  usePageTitle('Choose a new password')
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const navigate = useNavigate()
  const toast = useToast()
  const [expired, setExpired] = useState(!token)
  const [error, setError] = useState<string | null>(null)
  const form = useForm<z.infer<typeof resetSchema>>({ resolver: zodResolver(resetSchema) })
  const go = async (v: z.infer<typeof resetSchema>) => {
    setError(null)
    try {
      await api<void>('/auth/reset-password', {
        method: 'POST',
        body: { token, password: v.password },
        noRefresh: true,
      })
      toast('Password changed. Log in with your new password.')
      navigate('/login', { replace: true, state: { t: 'zoom' } })
    } catch (e) {
      const err = e as ApiError
      if (err.status === 410) setExpired(true)
      else setError(err.fieldErrors.password ?? err.message)
    }
  }
  if (expired) {
    return (
      <AuthCard title="Choose a new password">
        <ExpiredPanel
          action={
            <Button onClick={() => navigate('/forgot-password')} className="mt-1">
              Send a new link
            </Button>
          }
        />
      </AuthCard>
    )
  }
  return (
    <AuthCard title="Choose a new password">
      <form className="flex flex-col gap-[18px]" noValidate onSubmit={form.handleSubmit(go)}>
        <Field
          label="New password"
          type="password"
          autoComplete="new-password"
          hint={<PasswordStrength password={form.watch('password') ?? ''} />}
          error={form.formState.errors.password?.message}
          {...form.register('password')}
        />
        <Field
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          error={form.formState.errors.confirm?.message}
          {...form.register('confirm')}
        />
        {error && (
          <Notice tone="danger" role="alert">
            {error}
          </Notice>
        )}
        <Button type="submit" size="lg" loading={form.formState.isSubmitting}>
          Save password
        </Button>
      </form>
    </AuthCard>
  )
}

/** Verify email: auto-submits the token once. */
export function VerifyEmail() {
  usePageTitle('Verify email')
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const navigate = useNavigate()
  const toast = useToast()
  const { user, setUser } = useAuth()
  const fired = useRef(false)
  const verify = useMutation({
    mutationFn: () => api<User>('/auth/verify-email', { method: 'POST', body: { token }, noRefresh: true }),
    onSuccess: (u) => {
      if (user && user.id === u.id) setUser(u)
    },
  })
  const resend = useMutation({
    mutationFn: () => api<void>('/auth/verify-email/resend', { method: 'POST' }),
    onSuccess: () => toast('Verification email sent. Check your inbox.'),
    onError: (e: ApiError) => toast(e.message),
  })
  useEffect(() => {
    if (fired.current || !token) return
    fired.current = true
    verify.mutate()
  }, [token, verify])

  if (verify.isSuccess) {
    return (
      <AuthCard title="You're verified.">
        <p className="m-0 text-muted">You can book courts and invite friends now.</p>
        <Button size="lg" onClick={() => navigate('/play', { state: { t: 'fwd' } })}>
          Find a court
        </Button>
      </AuthCard>
    )
  }
  if (verify.isError || !token) {
    return (
      <AuthCard title="Verify email">
        <ExpiredPanel
          action={
            user ? (
              <Button className="mt-1" loading={resend.isPending} onClick={() => resend.mutate()}>
                Resend email
              </Button>
            ) : (
              <Button className="mt-1" onClick={() => navigate('/login?next=/play')}>
                Log in to resend
              </Button>
            )
          }
        />
      </AuthCard>
    )
  }
  return (
    <AuthCard title="Verifying…">
      <p className="m-0 text-muted" role="status">
        One moment.
      </p>
    </AuthCard>
  )
}
