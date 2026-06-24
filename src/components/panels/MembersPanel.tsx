import { useState, type FormEvent } from 'react'
import { useProjectMembers } from '../../hooks/useProjectMembers'
import type { ProjectRole } from '../../types'

type Props = {
  projectId: string
  onClose: () => void
}

const ROLE_LABELS: Record<ProjectRole, string> = {
  editor: 'Editor',
  viewer: 'Viewer',
}

export function MembersPanel({ projectId, onClose }: Props) {
  const { members, loading, error, inviteMember } = useProjectMembers(projectId, true)
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<ProjectRole>('editor')
  const [inviteError, setInviteError] = useState<string | null>(null)
  const [notRegistered, setNotRegistered] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const onInvite = async (e: FormEvent) => {
    e.preventDefault()
    setInviteError(null)
    setNotRegistered(false)
    setSubmitting(true)
    const result = await inviteMember(email, role)
    setSubmitting(false)
    if (!result.ok) {
      setNotRegistered(result.notRegistered)
      setInviteError(result.message)
      return
    }
    setEmail('')
  }

  return (
    <aside className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-white/10 bg-[#222840] shadow-2xl">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <h2 className="font-heading text-2xl uppercase tracking-wide text-white">Members</h2>
        <button type="button" className="text-[#e0e0e0] hover:text-white" onClick={onClose} aria-label="Close">
          ✕
        </button>
      </div>

      <div className="flex flex-1 flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto px-4 py-4">
          <h3 className="mb-2 text-xs font-medium uppercase tracking-wide text-[#a0a8b8]">Current members</h3>
          {loading ? (
            <p className="text-sm text-[#a0a8b8]">Loading…</p>
          ) : error ? (
            <p className="rounded border border-red-500/40 bg-red-950/40 px-3 py-2 text-sm text-red-200">{error}</p>
          ) : members.length === 0 ? (
            <p className="text-sm text-[#a0a8b8]">No members yet.</p>
          ) : (
            <ul className="space-y-2">
              {members.map((m) => (
                <li
                  key={m.id}
                  className="flex items-center justify-between gap-2 rounded border border-white/10 bg-[#1a1f2e] px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm text-white">{m.profile.email}</p>
                    {m.profile.full_name ? (
                      <p className="truncate text-xs text-[#a0a8b8]">{m.profile.full_name}</p>
                    ) : null}
                  </div>
                  <span className="shrink-0 rounded-full bg-white/10 px-2 py-0.5 text-xs text-[#e0e0e0]">
                    {ROLE_LABELS[m.role]}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <form
          onSubmit={(e) => void onInvite(e)}
          className="shrink-0 space-y-3 border-t border-white/10 px-4 py-4"
        >
          <h3 className="text-xs font-medium uppercase tracking-wide text-[#a0a8b8]">Invite member</h3>

          <label className="block text-[#e0e0e0]">
            <span className="text-xs uppercase tracking-wide text-[#a0a8b8]">Email</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                setNotRegistered(false)
                setInviteError(null)
              }}
              placeholder="user@example.com"
              className="mt-1 w-full rounded-md border border-white/10 bg-[#1a1f2e] px-2 py-2 text-white outline-none focus:border-[#ff3d3d]"
            />
          </label>

          <label className="block text-[#e0e0e0]">
            <span className="text-xs uppercase tracking-wide text-[#a0a8b8]">Role</span>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as ProjectRole)}
              className="mt-1 w-full rounded-md border border-white/10 bg-[#1a1f2e] px-2 py-2 text-white outline-none focus:border-[#ff3d3d]"
            >
              <option value="editor">Editor</option>
              <option value="viewer">Viewer</option>
            </select>
          </label>

          {notRegistered ? (
            <p className="text-sm text-amber-200" role="alert">
              Este usuario debe registrarse primero
            </p>
          ) : null}

          {inviteError && !notRegistered ? (
            <p className="rounded border border-red-500/40 bg-red-950/40 px-3 py-2 text-sm text-red-200" role="alert">
              {inviteError}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded bg-[#ff3d3d] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#e63535] disabled:opacity-60"
          >
            {submitting ? 'Inviting…' : 'Invite'}
          </button>
        </form>
      </div>
    </aside>
  )
}
