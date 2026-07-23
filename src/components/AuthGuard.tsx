import type { ReactNode } from 'react'
import { useAuth } from '../context/AuthContext'
import { Login } from '../pages/Login'
import { ResetPassword } from '../pages/ResetPassword'

export function AuthGuard({ children }: { children: ReactNode }) {
  const { session, loading, passwordRecovery } = useAuth()

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-base text-sm text-ink-muted">
        Loading…
      </div>
    )
  }

  if (passwordRecovery) {
    return <ResetPassword />
  }

  if (!session) {
    return <Login />
  }

  return <>{children}</>
}
