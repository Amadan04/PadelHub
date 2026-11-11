import { zodResolver } from '@hookform/resolvers/zod'
import { useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { z } from 'zod'
import type { ApiError } from '@/api/client'
import type { Governorate } from '@/api/types'
import { safeNext } from '@/lib/safeNext'
import { usePageTitle } from '@/app/usePageTitle'
import { homeFor, useAuth } from '@/auth/context'
import {
  Button,
  Field,
  FieldShell,
  inputClass,
  Notice,
  PasswordStrength,
  PhoneInput,
  Segmented,
} from '@/components/ui'
import { passwordProblem } from '@/lib/password'
import { useToast } from '@/components/ui/toast-context'
import { cn } from '@/lib/cn'
import { AuthCard } from './AuthCard'

const GOVS: Governorate[] = ['Capital', 'Muharraq', 'Northern', 'Southern']
const DEMO = import.meta.env.VITE_DEMO_MODE === 'true'
/** Seeded demo accounts (seed v2, D13); only rendered in demo builds. */
const DEMO_LOGINS = [
  ['Player', 'hussain@padelhub.bh'],
  ['Club manager', 'mariam@saarpadel.bh'],
  ['Admin', 'ziyad@padelhub.bh'],
] as const
const DEMO_PASSWORD = 'PadelHub2026'

const loginSchema = z.object({
  identifier: z.string().trim().min(3, 'Enter your email or username.'),
  password: z.string().min(1, 'Enter your password.'),
})

const phone = z
  .string()
  .trim()
  .regex(/^[0-9]{8}$/, 'Enter the 8 digits after +973.')

const registerSchema = z
  .object({
    role: z.enum(['player', 'club_manager']),
    name: z.string().trim().min(2, 'Enter your full name.').max(60),
    username: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z0-9_.]{3,20}$/, '3–20 letters, numbers, dots or underscores.'),
    email: z.string().trim().email('Enter a valid email.'),
    phone,
    password: z.string(),
    acceptTerms: z.literal(true, { message: 'Please accept to continue.' }),
    clubName: z.string().trim().optional(),
    governorate: z.string().optional(),
    area: z.string().trim().optional(),
    address: z.string().trim().optional(),
    crNumber: z.string().trim().optional(),
    clubPhone: z.string().trim().optional(),
  })
  .superRefine((v, ctx) => {
    const problem = passwordProblem(v.password, [v.username, v.email])
    if (problem) ctx.addIssue({ code: 'custom', path: ['password'], message: problem })
    if (v.role !== 'club_manager') return
    const need: Array<[keyof typeof v, string, boolean]> = [
      ['clubName', "Enter your club's name.", (v.clubName ?? '').length >= 2],
      ['governorate', 'Pick a governorate.', GOVS.includes(v.governorate as Governorate)],
      ['area', 'Enter the area.', (v.area ?? '').length >= 1],
      ['address', 'Enter the address.', (v.address ?? '').length >= 1],
      ['crNumber', 'Enter the CR number.', (v.crNumber ?? '').length >= 1],
      ['clubPhone', 'Enter the 8 digits after +973.', /^[0-9]{8}$/.test(v.clubPhone ?? '')],
    ]
    for (const [path, message, ok] of need) if (!ok) ctx.addIssue({ code: 'custom', path: [path], message })
  })

type LoginValues = z.infer<typeof loginSchema>
type RegisterValues = z.infer<typeof registerSchema>

function lockoutMessage(err: ApiError): string {
  const until = err.details.until
  if (typeof until === 'string') {
    const t = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Bahrain',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).format(new Date(until))
    return `Too many attempts. Try again at ${t}.`
  }
  return err.message
}

function LoginForm({ next }: { next: string | null }) {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState<string | null>(null)
  const fails = useRef<Record<string, number>>({})
  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { identifier: '', password: '' },
  })
  const go = async (v: LoginValues) => {
    setError(null)
    try {
      const u = await login(v.identifier, v.password)
      navigate(next ?? homeFor(u.role), { replace: true, state: { t: 'zoom' } })
    } catch (e) {
      const err = e as ApiError
      if (err.code === 'ACCOUNT_LOCKED' || err.status === 423) return setError(lockoutMessage(err))
      if (err.code === 'INVALID_CREDENTIALS') {
        // the API locks an account after 5 wrong passwords in a row (D12); say so before it happens
        const n = (fails.current[v.identifier.trim().toLowerCase()] ?? 0) + 1
        fails.current[v.identifier.trim().toLowerCase()] = n
        if (n >= 2)
          return setError(`${err.message} After 5 wrong tries in a row the account is locked for 15 minutes.`)
      }
      setError(err.message)
    }
  }
  const { errors, isSubmitting } = form.formState
  return (
    <form className="flex flex-col gap-[18px]" noValidate onSubmit={form.handleSubmit(go)}>
      <Field
        label="Email or username"
        autoComplete="username"
        error={errors.identifier?.message}
        {...form.register('identifier')}
      />
      <Field
        label="Password"
        type="password"
        autoComplete="current-password"
        error={errors.password?.message}
        {...form.register('password')}
      />
      <div className="-mt-2 flex justify-end">
        <Link to="/forgot-password" className="text-[13px] font-semibold text-court">
          Forgot password?
        </Link>
      </div>
      {error && (
        <Notice tone="danger" role="alert">
          {error}
        </Notice>
      )}
      <Button type="submit" size="lg" loading={isSubmitting}>
        Log in
      </Button>
      {DEMO && (
        <>
          <div className="flex items-center gap-3 text-xs font-medium text-muted">
            <span className="h-px flex-1 bg-border" />
            or jump in as a demo
            <span className="h-px flex-1 bg-border" />
          </div>
          <div className="flex flex-wrap gap-2">
            {DEMO_LOGINS.map(([label, email]) => (
              <Button
                key={label}
                variant="ghost"
                className="flex-1"
                onClick={() => void go({ identifier: email, password: DEMO_PASSWORD })}
              >
                {label}
              </Button>
            ))}
          </div>
        </>
      )}
    </form>
  )
}

function RegisterForm({
  next,
  invite,
  email,
}: {
  next: string | null
  invite: string | null
  email: string
}) {
  const { register: signUp } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const [error, setError] = useState<React.ReactNode>(null)
  const form = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      role: 'player',
      name: '',
      username: '',
      email,
      phone: '',
      password: '',
    } as Partial<RegisterValues>,
  })
  const role = form.watch('role')
  const pw = form.watch('password') ?? ''
  const { errors, isSubmitting } = form.formState

  const go = async (v: RegisterValues) => {
    setError(null)
    try {
      const u = await signUp({
        role: v.role,
        name: v.name,
        username: v.username,
        email: v.email,
        phone: `+973${v.phone}`,
        password: v.password,
        acceptTerms: true,
        ...(invite ? { inviteToken: invite } : {}),
        ...(v.role === 'club_manager'
          ? {
              club: {
                name: v.clubName ?? '',
                governorate: v.governorate as Governorate,
                area: v.area ?? '',
                address: v.address ?? '',
                contactPhone: `+973${v.clubPhone ?? ''}`,
                crNumber: v.crNumber ?? '',
              },
            }
          : {}),
      })
      toast('Verification email sent. Check your inbox.')
      navigate(next ?? homeFor(u.role), { replace: true, state: { t: 'zoom' } })
    } catch (e) {
      const err = e as ApiError
      const map: Record<string, keyof RegisterValues> = {
        name: 'name',
        username: 'username',
        email: 'email',
        phone: 'phone',
        password: 'password',
        'club.name': 'clubName',
        'club.area': 'area',
        'club.address': 'address',
        'club.crNumber': 'crNumber',
        'club.contactPhone': 'clubPhone',
      }
      for (const [field, msg] of Object.entries(err.fieldErrors)) {
        const k = map[field]
        if (k) form.setError(k, { message: msg })
      }
      if (err.code === 'DUPLICATE' || err.status === 409) {
        setError(
          <>
            {err.message || 'That email is already registered.'}{' '}
            <Link to="/login" className="underline">
              Log in instead?
            </Link>
          </>,
        )
      } else if (!Object.keys(err.fieldErrors).length) setError(err.message)
    }
  }

  return (
    <form className="flex flex-col gap-[18px]" noValidate onSubmit={form.handleSubmit(go)}>
      <fieldset className="m-0 flex gap-2 border-0 p-0">
        <legend className="sr-only">I want to</legend>
        {(
          [
            ['player', 'Player', 'Book and play'],
            ['club_manager', 'Club manager', 'List your club'],
          ] as const
        ).map(([value, label, sub]) => (
          <label
            key={value}
            className={cn(
              'flex-1 cursor-pointer rounded-control p-[14px] text-left has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-court',
              role === value
                ? 'border-[1.5px] border-court bg-court-tint'
                : 'border border-border bg-surface',
            )}
          >
            <input type="radio" value={value} className="sr-only" {...form.register('role')} />
            <span className="block text-[15px] font-bold">{label}</span>
            <span className="mt-0.5 block text-xs font-medium text-muted">{sub}</span>
          </label>
        ))}
      </fieldset>
      <Field label="Full name" autoComplete="name" error={errors.name?.message} {...form.register('name')} />
      <Field
        label="Username"
        autoComplete="username"
        autoCapitalize="none"
        error={errors.username?.message}
        hint="Friends find you by this"
        {...form.register('username')}
      />
      <Field
        label="Email"
        type="email"
        autoComplete="email"
        error={errors.email?.message}
        {...form.register('email')}
      />
      <PhoneInput label="Mobile number" error={errors.phone?.message} {...form.register('phone')} />
      <Field
        label="Password"
        type="password"
        autoComplete="new-password"
        hint={<PasswordStrength password={pw} personal={[form.watch('username'), form.watch('email')]} />}
        error={errors.password?.message}
        {...form.register('password')}
      />
      {role === 'club_manager' && (
        <>
          <Field label="Club name" error={errors.clubName?.message} {...form.register('clubName')} />
          <FieldShell label="Governorate" error={errors.governorate?.message}>
            {({ id, describedBy, invalid }) => (
              <select
                id={id}
                aria-describedby={describedBy}
                aria-invalid={invalid || undefined}
                className={inputClass}
                defaultValue=""
                {...form.register('governorate')}
              >
                <option value="" disabled>
                  Choose…
                </option>
                {GOVS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            )}
          </FieldShell>
          <Field label="Area" error={errors.area?.message} {...form.register('area')} />
          <Field
            label="Address"
            autoComplete="street-address"
            error={errors.address?.message}
            {...form.register('address')}
          />
          <Field label="CR number" error={errors.crNumber?.message} {...form.register('crNumber')} />
          <PhoneInput label="Club phone" error={errors.clubPhone?.message} {...form.register('clubPhone')} />
          <Notice tone="lime">
            New clubs go live after a quick check by the PadelHub team, usually within a day.
          </Notice>
        </>
      )}
      <label className="flex items-start gap-2.5 text-sm">
        <input type="checkbox" className="mt-0.5 size-5 accent-court" {...form.register('acceptTerms')} />
        <span>
          I agree to the{' '}
          <Link to="/terms" className="font-semibold text-court">
            Terms
          </Link>{' '}
          and{' '}
          <Link to="/privacy" className="font-semibold text-court">
            Privacy notice
          </Link>
        </span>
      </label>
      {errors.acceptTerms && (
        <div role="alert" className="-mt-3 text-[13px] font-semibold text-danger">
          {errors.acceptTerms.message}
        </div>
      )}
      {error && (
        <Notice tone="danger" role="alert">
          {error}
        </Notice>
      )}
      <Button type="submit" size="lg" loading={isSubmitting}>
        Create account
      </Button>
    </form>
  )
}

/** 1c Auth: /login and /register (segmented switches route; `?next=` and `?invite=` are kept). */
export default function AuthPage() {
  const location = useLocation()
  const { pathname, search } = location
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const isLogin = pathname.startsWith('/login')
  const next = safeNext(params.get('next'))
  const invite = params.get('invite')
  // prefilled from an email invite (navigation state, never the URL)
  const email = String((location.state as { email?: unknown } | null)?.email ?? '').slice(0, 254)
  usePageTitle(isLogin ? 'Log in' : 'Register')
  return (
    <AuthCard
      title={isLogin ? 'Ahlan! Welcome back.' : 'Join PadelHub'}
      sub={
        isLogin
          ? 'Log in to book, invite and track your games.'
          : 'Free for players. Clubs join after a quick check.'
      }
      onBack={() => navigate(-1)}
    >
      <Segmented
        label="Account"
        value={isLogin ? 'login' : 'register'}
        onChange={(v) => navigate(`/${v}${search}`, { replace: true, state: { t: 'tab' } })}
        options={[
          { value: 'login', label: 'Log in' },
          { value: 'register', label: 'Register' },
        ]}
      />
      {isLogin ? <LoginForm next={next} /> : <RegisterForm next={next} invite={invite} email={email} />}
    </AuthCard>
  )
}
