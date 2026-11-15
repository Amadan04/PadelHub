import { useEffect, useRef } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useAuth, ROLE_LABEL, homeFor } from '@/auth/context'
import { Avatar } from '@/components/ui'
import { useMyAvatar } from '@/features/me/avatar'
import { cn } from '@/lib/cn'
import { desktopTabs, hasChrome, isActive, mobileTabs } from './nav'
import { PageTransition } from './PageTransition'
import { useIsDesktop } from './useMediaQuery'
import { UnreadToasts } from './UnreadToasts'
import { useUnread } from './useUnread'

function Logo({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex items-center gap-2.5" aria-label="PadelHub home">
      <span
        aria-hidden="true"
        className="size-[26px] rounded-full bg-lime shadow-[inset_-5px_-5px_0_rgb(0_0_0/.14)]"
      />
      <span aria-hidden="true" className="display text-[21px] leading-none">
        PadelHub
      </span>
    </button>
  )
}

function TopNav() {
  const { user } = useAuth()
  const avatar = useMyAvatar(user)
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const unread = useUnread().data?.count ?? 0
  const role = user?.role ?? null
  return (
    <header className="relative z-10 flex h-[68px] flex-none items-center gap-7 border-b border-border bg-surface px-8">
      <Logo onClick={() => navigate(homeFor(user?.role), { state: { t: 'tab' } })} />
      <nav aria-label="Main" className="flex flex-1 gap-1">
        {desktopTabs(role).map((t) => {
          const active = isActive(t, pathname)
          return (
            <NavLink
              key={t.to}
              to={t.to}
              state={{ t: 'tab' }}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'rounded-control px-4 py-[9px] text-sm whitespace-nowrap',
                active ? 'bg-court-deep font-semibold text-white' : 'font-medium text-ink hover:bg-fill',
              )}
            >
              {t.label}
            </NavLink>
          )
        })}
      </nav>
      {user && (
        <>
          <Link
            to="/alerts"
            state={{ t: 'tab' }}
            className="relative flex items-center gap-2 rounded-control bg-fill px-4 py-[9px] text-sm font-semibold whitespace-nowrap text-ink"
            aria-label={unread > 0 ? `Alerts, ${unread} unread` : 'Alerts'}
          >
            Alerts{' '}
            {unread > 0 && (
              <span
                aria-hidden="true"
                className="grid h-5 min-w-5 place-items-center rounded-control bg-lime px-1.5 text-[11px] font-bold text-ink"
              >
                {unread}
              </span>
            )}
          </Link>
          <Link to="/me" state={{ t: 'tab' }} className="flex items-center gap-2.5">
            {/* no aria-label: the name is the visible text ("Hussain Humood Player") plus ", account" (WCAG 2.5.3) */}
            <span className="text-right leading-[1.2] whitespace-nowrap">
              <span className="block text-[13px] font-semibold">{user.name}</span>{' '}
              <span className="block text-[11px] font-medium text-muted">{ROLE_LABEL[user.role]}</span>
              <span className="sr-only">, account</span>
            </span>
            <Avatar initials={user.initials} src={avatar} size={38} tone="court" />
          </Link>
        </>
      )}
    </header>
  )
}

function TabBar() {
  const { user } = useAuth()
  const { pathname } = useLocation()
  const unread = useUnread().data?.count ?? 0
  const tabs = mobileTabs(user?.role ?? null)
  const ref = useRef<HTMLElement>(null)
  // publish the bar height so page-level sticky bars (club page CTA) sit above it
  useEffect(() => {
    const el = ref.current
    const root = document.documentElement
    if (!el) return
    const set = () => root.style.setProperty('--tabbar-h', `${el.offsetHeight}px`)
    set()
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(set)
    ro?.observe(el)
    return () => {
      ro?.disconnect()
      root.style.removeProperty('--tabbar-h')
    }
  }, [])
  return (
    <nav
      ref={ref}
      aria-label="Main"
      className="sticky bottom-0 z-10 flex flex-none gap-1 border-t border-border bg-surface px-[14px] pt-2 pb-[max(26px,env(safe-area-inset-bottom))]"
    >
      {tabs.map((t) => {
        const active = isActive(t, pathname)
        const badge = t.badge === 'unread' && unread > 0 ? unread : 0
        return (
          <NavLink
            key={t.to}
            to={t.to}
            state={{ t: 'tab' }}
            aria-current={active ? 'page' : undefined}
            className="relative flex min-h-11 flex-1 flex-col items-center gap-[5px] py-1.5"
          >
            <span
              aria-hidden="true"
              className={cn('grid h-[26px] w-10 place-items-center rounded-control', active && 'bg-lime')}
            >
              <span
                className={cn('size-2 rounded-full', active ? 'bg-ink' : 'border-[1.5px] border-muted')}
              />
            </span>
            {badge > 0 && (
              <span
                aria-hidden="true"
                className="absolute top-0.5 right-[calc(50%-26px)] grid h-[18px] min-w-[18px] place-items-center rounded-control bg-court-deep px-[5px] text-[10px] font-bold text-white"
              >
                {badge}
              </span>
            )}
            <span className={cn('text-[11px] text-ink', active ? 'font-bold' : 'font-semibold')}>
              {t.label}
            </span>
            {/* the count is read here, after the visible label (WCAG 2.5.3: the name contains what is shown) */}
            {badge > 0 && <span className="sr-only">, {badge} unread</span>}
          </NavLink>
        )
      })}
    </nav>
  )
}

/** Desktop: 68px top nav. Mobile: 50px top spacer + bottom tab bar. Splash/onboarding/auth have no chrome. */
export function AppShell() {
  const { pathname } = useLocation()
  const desktop = useIsDesktop()
  const chrome = hasChrome(pathname)
  const { user } = useAuth()
  return (
    <div className="flex min-h-svh flex-col bg-bg text-ink">
      <a
        href="#content"
        className="sr-only-focusable fixed top-2 left-2 z-[70] rounded-control bg-ink px-4 py-3 font-semibold text-white"
      >
        Skip to content
      </a>
      {chrome && desktop && <TopNav />}
      {chrome && !desktop && <div aria-hidden="true" className="h-[50px] flex-none" />}
      <main
        id="content"
        tabIndex={-1}
        className={cn('relative flex min-h-0 flex-1 flex-col outline-none', chrome && 'soft-bg')}
      >
        <PageTransition />
      </main>
      {chrome && !desktop && <TabBar />}
      {user && <UnreadToasts />}
    </div>
  )
}
