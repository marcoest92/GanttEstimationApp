import { useCallback, useEffect, useRef, useState } from 'react'
import type { TimelineScale } from '../../types'

type Props = {
  projectId: string | null
  projectName: string
  onRenameProject: (name: string) => void | Promise<void>
  scale: TimelineScale
  onScaleChange: (s: TimelineScale) => void
  userEmail?: string | null
  onSignOut?: () => void | Promise<void>
  showMembersButton?: boolean
  onOpenMembers?: () => void
}

export function TopBar({
  projectId,
  projectName,
  onRenameProject,
  scale,
  onScaleChange,
  userEmail,
  onSignOut,
  showMembersButton,
  onOpenMembers,
}: Props) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(projectName)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!editing) setDraft(projectName)
  }, [projectName, editing])

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus()
      inputRef.current?.select()
    }
  }, [editing])

  const commit = useCallback(async () => {
    const t = draft.trim()
    if (!t) {
      setDraft(projectName)
      setEditing(false)
      return
    }
    if (t !== projectName) await onRenameProject(t)
    setEditing(false)
  }, [draft, projectName, onRenameProject])

  const pill = (s: TimelineScale, label: string) => (
    <button
      type="button"
      onClick={() => onScaleChange(s)}
      className={`rounded-full px-3 py-1 text-sm font-medium transition ${
        scale === s ? 'bg-[#ff3d3d] text-white' : 'bg-white/10 text-[#e0e0e0] hover:bg-white/15'
      }`}
    >
      {label}
    </button>
  )

  const displayName = projectName || 'Project'
  const canEdit = Boolean(projectId)

  return (
    <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#1a1f2e] px-4 py-3">
      <div className="min-w-0 flex-1">
        {editing ? (
          <input
            ref={inputRef}
            type="text"
            className="font-heading w-full max-w-xl border-b-2 border-[#ff3d3d] bg-transparent py-0.5 text-3xl uppercase tracking-wide text-white outline-none md:text-4xl"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={() => void commit()}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                void commit()
              }
            }}
            aria-label="Project name"
          />
        ) : (
          <button
            type="button"
            disabled={!canEdit}
            title={canEdit ? 'Click to rename project' : undefined}
            className={`max-w-full truncate text-left font-heading text-3xl uppercase tracking-wide md:text-4xl ${
              canEdit ? 'cursor-text text-white hover:text-[#e0e0e0]' : 'cursor-default text-white'
            }`}
            onClick={() => {
              if (!canEdit) return
              setDraft(displayName)
              setEditing(true)
            }}
          >
            {displayName}
          </button>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {showMembersButton && onOpenMembers ? (
          <button
            type="button"
            onClick={onOpenMembers}
            className="rounded px-2.5 py-1 text-xs text-[#a0a8b8] transition hover:bg-white/10 hover:text-white"
          >
            Members
          </button>
        ) : null}
        <div className="flex gap-1 rounded-full bg-[#222840] p-1">
          {pill('day', 'Days')}
          {pill('week', 'Weeks')}
          {pill('month', 'Months')}
        </div>
        {onSignOut ? (
          <div className="flex items-center gap-2 border-l border-white/10 pl-2">
            {userEmail ? (
              <span className="hidden max-w-[140px] truncate text-xs text-[#a0a8b8] sm:inline" title={userEmail}>
                {userEmail}
              </span>
            ) : null}
            <button
              type="button"
              onClick={() => void onSignOut()}
              className="rounded px-2 py-1 text-xs text-[#a0a8b8] transition hover:bg-white/10 hover:text-white"
            >
              Sign out
            </button>
          </div>
        ) : null}
      </div>
    </header>
  )
}
