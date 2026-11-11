import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { api, setAccessToken, type ApiError } from '@/api/client'
import type { AuthResponse, User } from '@/api/types'
import { usePageTitle } from '@/app/usePageTitle'
import { ROLE_LABEL, useAuth } from '@/auth/context'
import { Button, Field, Notice, PasswordStrength, PhoneInput, SwitchRow } from '@/components/ui'
import { passwordProblem } from '@/lib/password'
import { useToast } from '@/components/ui/toast-context'
import { DeleteAccount } from './DeleteAccount'
import { AvatarPicker } from './AvatarPicker'

const profileSchema = z.object({
  name: z.string().trim().min(2, 'Enter your full name.').max(60),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_.]{3,20}$/, '3–20 letters, numbers, dots or underscores.'),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9]{8}$/, 'Enter the 8 digits after +973.'),
})
type ProfileValues = z.infer<typeof profileSchema>

const passwordSchema = z.object({
  currentPassword: z.string().min(1, 'Enter your current password.'),
  newPassword: z.string(),
})
type PasswordValues = z.infer<typeof passwordSchema>

/** "+97333124471" → "+973 3312 4471" */
function prettyPhone(p: string | null): string {
  const d = (p ?? '').replace(/\D/g, '')
  return d.length === 11 ? `+${d.slice(0, 3)} ${d.slice(3, 7)} ${d.slice(7)}` : (p ?? '')
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section
      className="flex flex-col gap-3 rounded-card border border-border bg-surface p-[18px]"
      aria-label={title}
    >
      <h2 className="t-section m-0">{title}</h2>
      {children}
    </section>
  )
}

function ProfileCard({ user }: { user: User }) {
  const { setUser } = useAuth()
  const toast = useToast()
  const form = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user.name,
      username: user.username,
      phone: (user.phone ?? '').replace(/^\+973/, ''),
    },
  })
  const { errors, isSubmitting, isDirty } = form.formState
  const save = form.handleSubmit(async (v) => {
    try {
      const u = await api<User>('/me', { method: 'PATCH', body: { ...v, phone: `+973${v.phone}` } })
      setUser(u)
      form.reset({ name: u.name, username: u.username, phone: (u.phone ?? '').replace(/^\+973/, '') })
      toast('Profile saved.')
    } catch (e) {
      const err = e as ApiError
      const field = (err.details.field as keyof ProfileValues | undefined) ?? undefined
      if (field) form.setError(field, { message: err.message })
      for (const [f, msg] of Object.entries(err.fieldErrors))
        if (f === 'name' || f === 'username' || f === 'phone') form.setError(f, { message: msg })
      if (!field && !Object.keys(err.fieldErrors).length) form.setError('root', { message: err.message })
    }
  })
  return (
    <Card title="Profile">
      <form noValidate onSubmit={(e) => void save(e)} className="flex flex-col gap-3">
        <Field
          label="Full name"
          autoComplete="name"
          error={errors.name?.message}
          {...form.register('name')}
        />
        <Field
          label="Username"
          autoComplete="username"
          error={errors.username?.message}
          {...form.register('username')}
        />
        <PhoneInput label="Mobile number" error={errors.phone?.message} {...form.register('phone')} />
        {errors.root && (
          <Notice tone="danger" role="alert">
            {errors.root.message}
          </Notice>
        )}
        <Button type="submit" className="self-start" disabled={!isDirty} loading={isSubmitting}>
          Save
        </Button>
      </form>
    </Card>
  )
}

function PasswordCard() {
  const { user, setUser } = useAuth()
  const personal = [user?.username, user?.email]
  const toast = useToast()
  const form = useForm<PasswordValues>({
    resolver: zodResolver(
      passwordSchema.superRefine((v, ctx) => {
        const problem = passwordProblem(v.newPassword, personal)
        if (problem) ctx.addIssue({ code: 'custom', path: ['newPassword'], message: problem })
      }),
    ),
    defaultValues: { currentPassword: '', newPassword: '' },
  })
  const { errors, isSubmitting } = form.formState
  const save = form.handleSubmit(async (v) => {
    try {
      const r = await api<AuthResponse>('/me/password', { method: 'PATCH', body: v })
      setAccessToken(r.accessToken)
      setUser(r.user)
      form.reset()
      toast('Password changed. Other devices were signed out.')
    } catch (e) {
      const err = e as ApiError
      const fe = err.fieldErrors
      if (fe.currentPassword) form.setError('currentPassword', { message: fe.currentPassword })
      else if (fe.newPassword) form.setError('newPassword', { message: fe.newPassword })
      else form.setError('root', { message: err.message })
    }
  })
  return (
    <Card title="Password">
      <form noValidate onSubmit={(e) => void save(e)} className="flex flex-col gap-3">
        <Field
          label="Current password"
          type="password"
          autoComplete="current-password"
          error={errors.currentPassword?.message}
          {...form.register('currentPassword')}
        />
        <Field
          label="New password"
          type="password"
          autoComplete="new-password"
          hint={<PasswordStrength password={form.watch('newPassword') ?? ''} personal={personal} />}
          error={errors.newPassword?.message}
          {...form.register('newPassword')}
        />
        {errors.root && (
          <Notice tone="danger" role="alert">
            {errors.root.message}
          </Notice>
        )}
        <Button type="submit" className="self-start" loading={isSubmitting}>
          Change password
        </Button>
      </form>
    </Card>
  )
}

function PrefsCard({ user }: { user: User }) {
  const { setUser } = useAuth()
  const toast = useToast()
  const osReduced =
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const m = useMutation({
    mutationFn: (body: Record<string, boolean>) => api<User>('/me/preferences', { method: 'PATCH', body }),
    onSuccess: setUser,
    onError: (e) => toast((e as ApiError).message),
  })
  const email = user.prefs.emailNotifications !== false
  const reduce = user.prefs.reduceMotion ?? osReduced
  return (
    <div className="rounded-card border border-border bg-surface px-[18px] py-1.5">
      <div className="border-b border-border">
        <SwitchRow
          label="Email notifications"
          description="Confirmations, invites, waitlist alerts"
          checked={email}
          disabled={m.isPending}
          onChange={(v) => m.mutate({ emailNotifications: v })}
        />
      </div>
      <SwitchRow
        label="Reduce motion"
        description="Use simple fades instead of 3D transitions"
        checked={reduce}
        disabled={m.isPending}
        onChange={(v) => m.mutate({ reduceMotion: v })}
      />
    </div>
  )
}

/** Me: profile, password, email and motion preferences, log out (spec/07 "Me"). */
export default function MePage() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  usePageTitle('Me')
  if (!user) return null
  return (
    <div className="page flex flex-col gap-4 !pt-4" style={{ maxWidth: 620 }}>
      <div className="flex items-center gap-4">
        <AvatarPicker user={user} />
        <div className="min-w-0">
          <h1 className="t-profile m-0 truncate">{user.name}</h1>
          <div className="text-sm font-medium break-all text-muted">
            {user.email}
            {user.phone && ` · ${prettyPhone(user.phone)}`}
          </div>
          <div className="text-xs font-medium text-muted">
            @{user.username}
            {user.role !== 'player' && ` · ${ROLE_LABEL[user.role]}`}
          </div>
        </div>
      </div>
      <PrefsCard user={user} />
      <ProfileCard user={user} />
      <PasswordCard />
      {user.role === 'player' && <DeleteAccount />}
      <p className="m-0 text-xs font-medium text-muted">
        <Link to="/privacy">Privacy notice</Link> · <Link to="/terms">Terms</Link>
      </p>
      <Button
        variant="danger-text"
        className="self-start !px-0"
        onClick={() => void logout().then(() => navigate('/', { replace: true, state: { t: 'back' } }))}
      >
        Log out
      </Button>
    </div>
  )
}
