import { useState, type FormEvent } from 'react'
import { useAuth } from '../context/AuthContext'

export function Login() {
  const { signInOrSignUp } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    const { error: authError } = await signInOrSignUp(email.trim(), password)
    setSubmitting(false)
    if (authError) setError(authError)
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#1a1f2e] px-6">
      <div className="w-full max-w-sm">
        <h1 className="font-heading mb-2 text-center text-4xl uppercase tracking-wide text-white">
          Estimaciones
        </h1>
        <p className="mb-8 text-center text-sm text-[#a0a8b8]">
          Ingresa con tu correo. Si no tienes cuenta, se creará automáticamente.
        </p>

        <form onSubmit={(e) => void onSubmit(e)} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium uppercase tracking-wide text-[#a0a8b8]">Correo</span>
            <input
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="rounded border border-white/10 bg-[#222840] px-3 py-2.5 text-sm text-white outline-none transition focus:border-[#ff3d3d]"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium uppercase tracking-wide text-[#a0a8b8]">Contraseña</span>
            <input
              type="password"
              autoComplete="current-password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="rounded border border-white/10 bg-[#222840] px-3 py-2.5 text-sm text-white outline-none transition focus:border-[#ff3d3d]"
            />
          </label>

          {error ? (
            <p className="rounded border border-red-500/40 bg-red-950/40 px-3 py-2 text-sm text-red-200" role="alert">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 rounded bg-[#ff3d3d] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#e63535] disabled:opacity-60"
          >
            {submitting ? 'Ingresando…' : 'Continuar'}
          </button>
        </form>
      </div>
    </div>
  )
}
