import { useState, type FormEvent } from 'react'
import { useAuth } from '../context/AuthContext'

export function ResetPassword() {
  const { updatePassword, cancelPasswordRecovery } = useAuth()
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)

    if (password !== confirmPassword) {
      setError('Las contraseñas no coinciden')
      return
    }

    setSubmitting(true)
    const { error: updateError } = await updatePassword(password)
    setSubmitting(false)
    if (updateError) setError(updateError)
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-base px-6">
      <div className="w-full max-w-sm">
        <h1 className="font-heading mb-2 text-center text-4xl uppercase tracking-wide text-white">
          Nueva contraseña
        </h1>
        <p className="mb-8 text-center text-sm text-ink-muted">
          Define una nueva contraseña para tu cuenta.
        </p>

        <form onSubmit={(e) => void onSubmit(e)} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium uppercase tracking-wide text-ink-muted">Nueva contraseña</span>
            <input
              type="password"
              autoComplete="new-password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="rounded border border-white/10 bg-panel px-3 py-2.5 text-sm text-white outline-none transition focus:border-accent"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium uppercase tracking-wide text-ink-muted">Confirmar contraseña</span>
            <input
              type="password"
              autoComplete="new-password"
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="rounded border border-white/10 bg-panel px-3 py-2.5 text-sm text-white outline-none transition focus:border-accent"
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
            className="mt-2 rounded bg-accent px-4 py-2.5 text-sm font-medium text-white transition hover:bg-accent-hover disabled:opacity-60"
          >
            {submitting ? 'Guardando…' : 'Guardar contraseña'}
          </button>

          <button
            type="button"
            onClick={cancelPasswordRecovery}
            className="text-center text-xs text-ink-muted underline-offset-2 hover:text-white hover:underline"
          >
            Cancelar
          </button>
        </form>
      </div>
    </div>
  )
}
