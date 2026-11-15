import { QueryClientProvider } from '@tanstack/react-query'
import { domAnimation, LazyMotion, MotionConfig } from 'framer-motion'
import { useState, type ReactNode } from 'react'
import { RouterProvider } from 'react-router-dom'
import { makeQueryClient } from '@/api/queryClient'
import { AuthProvider } from '@/auth/AuthProvider'
import { useAuth } from '@/auth/context'
import { ToastProvider } from '@/components/ui/Toast'
import { useToast } from '@/components/ui/toast-context'
import { makeRouter } from './router'

/** Me → "Reduce motion" overrides the OS setting; null follows the OS (spec/07 Me). */
function MotionPrefs({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const pref = user?.prefs.reduceMotion
  return (
    <MotionConfig reducedMotion={pref === true ? 'always' : pref === false ? 'never' : 'user'}>
      {children}
    </MotionConfig>
  )
}

function Session({ children }: { children: ReactNode }) {
  const toast = useToast()
  return (
    <AuthProvider
      onSessionEnd={(reason) =>
        toast(
          reason === 'deactivated'
            ? 'This account has been deactivated. Contact PadelHub if you think this is a mistake.'
            : 'Your session ended. Log in again to continue.',
        )
      }
    >
      <MotionPrefs>{children}</MotionPrefs>
    </AuthProvider>
  )
}

export function App() {
  const [queryClient] = useState(makeQueryClient)
  const [router] = useState(makeRouter)
  // LazyMotion + `m` components: only framer-motion's DOM animation features ship (the app uses no layout or
  // drag animations), which keeps the first bundle smaller (NFR01)
  return (
    <LazyMotion features={domAnimation} strict>
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <Session>
            <RouterProvider router={router} future={{ v7_startTransition: true }} />
          </Session>
        </ToastProvider>
      </QueryClientProvider>
    </LazyMotion>
  )
}
