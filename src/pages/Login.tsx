import { useState, type FormEvent } from 'react'
import { useAuth } from '../context/AuthContext'

export function Login() {
  const { signInOrSignUp, sendPasswordReset } = useAuth()
  const [mode, setMode] = useState<'signin' | 'forgot'>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    const { error: authError } = await signInOrSignUp(email.trim(), password)
    setSubmitting(false)
    if (authError) setError(authError)
  }

  const onSubmitForgot = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setInfo(null)
    setSubmitting(true)
    const { error: resetError } = await sendPasswordReset(email.trim())
    setSubmitting(false)
    if (resetError) {
      setError(resetError)
      return
    }
    setInfo('Si el correo existe, te enviamos un link para restablecer tu contraseña.')
  }

  const switchMode = (nextMode: 'signin' | 'forgot') => {
    setMode(nextMode)
    setError(null)
    setInfo(null)
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#1a1f2e] px-6">
      <div className="w-full max-w-sm">
        <h1 className="font-heading mb-2 text-center text-4xl uppercase tracking-wide text-white">
          Estimaciones
        </h1>
        <p className="mb-8 text-center text-sm text-[#a0a8b8]">
          {mode === 'signin'
            ? 'Ingresa con tu correo. Si no tienes cuenta, se creará automáticamente.'
            : 'Ingresa tu correo y te enviaremos un link para restablecer tu contraseña.'}
        </p>

        {mode === 'signin' ? (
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

            <button
              type="button"
              onClick={() => switchMode('forgot')}
              className="text-center text-xs text-[#a0a8b8] underline-offset-2 hover:text-white hover:underline"
            >
              ¿Olvidaste tu contraseña?
            </button>
          </form>
        ) : (
          <form onSubmit={(e) => void onSubmitForgot(e)} className="flex flex-col gap-4">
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

            {error ? (
              <p className="rounded border border-red-500/40 bg-red-950/40 px-3 py-2 text-sm text-red-200" role="alert">
                {error}
              </p>
            ) : null}

            {info ? (
              <p className="rounded border border-emerald-500/40 bg-emerald-950/40 px-3 py-2 text-sm text-emerald-200">
                {info}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 rounded bg-[#ff3d3d] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#e63535] disabled:opacity-60"
            >
              {submitting ? 'Enviando…' : 'Enviar link de recuperación'}
            </button>

            <button
              type="button"
              onClick={() => switchMode('signin')}
              className="text-center text-xs text-[#a0a8b8] underline-offset-2 hover:text-white hover:underline"
            >
              Volver a iniciar sesión
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
