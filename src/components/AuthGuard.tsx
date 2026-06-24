import type { ReactNode } from 'react'
import { useAuth } from '../context/AuthContext'
import { Login } from '../pages/Login'

export function AuthGuard({ children }: { children: ReactNode }) {
  const { session, loading } = useAuth()

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#1a1f2e] text-sm text-[#a0a8b8]">
        Loading…
      </div>
    )
  }

  if (!session) {
    return <Login />
  }

  return <>{children}</>
}
