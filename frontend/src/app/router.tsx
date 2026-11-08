/* eslint-disable react-refresh/only-export-components -- route table module, not hot-reloaded */
import { lazy, Suspense, type ReactNode } from 'react'
import { createBrowserRouter, type RouteObject } from 'react-router-dom'
import { NotFound, RouteError } from '@/pages/NotFound'
import { Placeholder } from '@/pages/Placeholder'
import { GuestOnly, RequireRole } from './guards'
import { AppShell } from './shell/AppShell'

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
      { path: '/', element: <Placeholder title="Book the court. Bring the four." phase="P4" /> },
      { path: '/welcome', element: <Placeholder title="Welcome" phase="P4" /> },
      {
        path: '/login',
        element: (
          <GuestOnly>
            <Placeholder title="Log in" phase="P4" />
          </GuestOnly>
        ),
      },
      {
        path: '/register',
        element: (
          <GuestOnly>
            <Placeholder title="Register" phase="P4" />
          </GuestOnly>
        ),
      },
      { path: '/forgot-password', element: <Placeholder title="Forgot password" phase="P4" /> },
      { path: '/reset-password', element: <Placeholder title="Reset password" phase="P4" /> },
      { path: '/verify-email', element: <Placeholder title="Verify email" phase="P4" /> },
      { path: '/invite/:token', element: <Placeholder title="You're invited" phase="P5" /> },
      { path: '/b/:code', element: <Placeholder title="Shared booking" phase="P5" /> },
      { path: '/play', element: <Placeholder title="Find a court" phase="P4" /> },
      { path: '/clubs/:slug', element: <Placeholder title="Club" phase="P4" /> },
      { path: '/clubs/:slug/book', element: player(<Placeholder title="Who's playing" phase="P4" />) },
      { path: '/bookings', element: player(<Placeholder title="My bookings" phase="P4" />) },
      {
        path: '/bookings/:id/confirmed',
        element: player(<Placeholder title="Booking confirmed" phase="P4" />),
      },
      { path: '/bookings/:id/review', element: player(<Placeholder title="Review" phase="P5" />) },
      { path: '/alerts', element: loggedIn(<Placeholder title="Alerts" phase="P5" />) },
      { path: '/me', element: loggedIn(<Placeholder title="Me" phase="P5" />) },
      { path: '/manager', element: manager(<Placeholder title="Today" phase="P6" />) },
      { path: '/manager/reports', element: manager(<Placeholder title="Reports" phase="P6" />) },
      { path: '/manager/club/*', element: manager(<Placeholder title="Club settings" phase="P6" />) },
      { path: '/admin', element: admin(<Placeholder title="Admin" phase="P7" />) },
      { path: '/admin/:tab', element: admin(<Placeholder title="Admin" phase="P7" />) },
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
