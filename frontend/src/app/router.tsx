/* eslint-disable react-refresh/only-export-components -- route table module, not hot-reloaded */
import { lazy, Suspense, type ReactNode } from 'react'
import { createBrowserRouter, type RouteObject } from 'react-router-dom'
import { NotFound, RouteError } from '@/pages/NotFound'
import { GuestOnly, RequireRole } from './guards'
import { AppShell } from './shell/AppShell'

const Intro = lazy(() => import('@/pages/intro/Intro'))
const AuthPage = lazy(() => import('@/pages/auth/AuthPage'))
const ForgotPassword = lazy(() =>
  import('@/pages/auth/AccountLinks').then((m) => ({ default: m.ForgotPassword })),
)
const ResetPassword = lazy(() =>
  import('@/pages/auth/AccountLinks').then((m) => ({ default: m.ResetPassword })),
)
const VerifyEmail = lazy(() => import('@/pages/auth/AccountLinks').then((m) => ({ default: m.VerifyEmail })))
const Play = lazy(() => import('@/pages/play/Play'))
const ClubPage = lazy(() => import('@/pages/club/ClubPage'))
const BookPage = lazy(() => import('@/pages/book/BookPage'))
const ConfirmedPage = lazy(() => import('@/pages/book/ConfirmedPage'))
const BookingsPage = lazy(() => import('@/pages/bookings/BookingsPage'))
const AlertsPage = lazy(() => import('@/pages/alerts/AlertsPage'))
const ReviewPage = lazy(() => import('@/pages/review/ReviewPage'))
const MePage = lazy(() => import('@/pages/me/MePage'))
const SharedBooking = lazy(() =>
  import('@/pages/share/SharePages').then((m) => ({ default: m.SharedBooking })),
)
const InviteClaim = lazy(() => import('@/pages/share/SharePages').then((m) => ({ default: m.InviteClaim })))
const Privacy = lazy(() => import('@/pages/legal/Legal').then((m) => ({ default: m.Privacy })))
const Terms = lazy(() => import('@/pages/legal/Legal').then((m) => ({ default: m.Terms })))
const TodayPage = lazy(() => import('@/pages/manager/TodayPage'))
const ReportsPage = lazy(() => import('@/pages/manager/ReportsPage'))
const AdminPage = lazy(() => import('@/pages/admin/AdminPage'))
const ClubSettingsPage = lazy(() => import('@/pages/manager/club/ClubSettingsPage'))
const UiGallery = lazy(() => import('@/dev/UiGallery'))
const DevCourt = lazy(() => import('@/dev/DevCourt'))

const showGallery = import.meta.env.DEV || import.meta.env.VITE_DEMO_MODE === 'true'

function L({ children }: { children: ReactNode }) {
  return <Suspense fallback={null}>{children}</Suspense>
}

const player = (el: ReactNode) => <RequireRole roles={['player']}>{el}</RequireRole>
const manager = (el: ReactNode) => <RequireRole roles={['club_manager']}>{el}</RequireRole>
const admin = (el: ReactNode) => <RequireRole roles={['admin']}>{el}</RequireRole>
const loggedIn = (el: ReactNode) => <RequireRole>{el}</RequireRole>

export const routes: RouteObject[] = [
  {
    element: <AppShell />,
    errorElement: <RouteError />,
    children: [
      {
        path: '/',
        handle: { screen: 'intro' },
        element: (
          <L>
            <Intro />
          </L>
        ),
      },
      {
        path: '/welcome',
        handle: { screen: 'intro' },
        element: (
          <L>
            <Intro />
          </L>
        ),
      },
      {
        path: '/login',
        handle: { screen: 'auth' },
        element: (
          <GuestOnly>
            <L>
              <AuthPage />
            </L>
          </GuestOnly>
        ),
      },
      {
        path: '/register',
        handle: { screen: 'auth' },
        element: (
          <GuestOnly>
            <L>
              <AuthPage />
            </L>
          </GuestOnly>
        ),
      },
      {
        path: '/forgot-password',
        element: (
          <L>
            <ForgotPassword />
          </L>
        ),
      },
      {
        path: '/reset-password',
        element: (
          <L>
            <ResetPassword />
          </L>
        ),
      },
      {
        path: '/verify-email',
        element: (
          <L>
            <VerifyEmail />
          </L>
        ),
      },
      {
        path: '/terms',
        element: (
          <L>
            <Terms />
          </L>
        ),
      },
      {
        path: '/privacy',
        element: (
          <L>
            <Privacy />
          </L>
        ),
      },
      {
        path: '/invite/:token',
        element: (
          <L>
            <InviteClaim />
          </L>
        ),
      },
      {
        path: '/b/:code',
        element: (
          <L>
            <SharedBooking />
          </L>
        ),
      },
      {
        path: '/play',
        element: (
          <L>
            <Play />
          </L>
        ),
      },
      {
        path: '/clubs/:slug',
        element: (
          <L>
            <ClubPage />
          </L>
        ),
      },
      {
        path: '/clubs/:slug/book',
        element: player(
          <L>
            <BookPage />
          </L>,
        ),
      },
      {
        path: '/bookings',
        element: player(
          <L>
            <BookingsPage />
          </L>,
        ),
      },
      {
        path: '/bookings/:id/confirmed',
        element: player(
          <L>
            <ConfirmedPage />
          </L>,
        ),
      },
      {
        path: '/bookings/:id/review',
        element: player(
          <L>
            <ReviewPage />
          </L>,
        ),
      },
      {
        path: '/alerts',
        element: loggedIn(
          <L>
            <AlertsPage />
          </L>,
        ),
      },
      {
        path: '/me',
        element: loggedIn(
          <L>
            <MePage />
          </L>,
        ),
      },
      {
        path: '/manager',
        element: manager(
          <L>
            <TodayPage />
          </L>,
        ),
      },
      {
        path: '/manager/reports',
        element: manager(
          <L>
            <ReportsPage />
          </L>,
        ),
      },
      {
        path: '/manager/club/*',
        element: manager(
          <L>
            <ClubSettingsPage />
          </L>,
        ),
      },
      {
        path: '/admin',
        element: admin(
          <L>
            <AdminPage />
          </L>,
        ),
      },
      {
        path: '/admin/:tab',
        element: admin(
          <L>
            <AdminPage />
          </L>,
        ),
      },
      ...(showGallery
        ? [
            {
              path: '/dev/ui',
              element: (
                <L>
                  <UiGallery />
                </L>
              ),
            },
            {
              path: '/dev/court',
              element: (
                <L>
                  <DevCourt />
                </L>
              ),
            },
          ]
        : []),
      { path: '*', element: <NotFound /> },
    ],
  },
]

export function makeRouter() {
  return createBrowserRouter(routes, { future: { v7_relativeSplatPath: true } })
}
