import { useCallback, useEffect, useRef, useState } from 'react'
import { countWorkingDays } from '../../lib/workingDays'
import { parseDateOnly } from '../../lib/dates'
import type { Task } from '../../types'
import { ROW_HEIGHT } from '../../types'

type Props = {
  task: Task
  onToggleCollapse: (collapsed: boolean) => void
  onRenameTask: (taskId: string, name: string) => void | Promise<void>
}

export function TaskHeaderRow({ task, onToggleCollapse, onRenameTask }: Props) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(task.name)
  const inputRef = useRef<HTMLInputElement>(null)

  const totalWd = task.subtasks.reduce((sum, s) => {
    return sum + countWorkingDays(parseDateOnly(s.start_date), parseDateOnly(s.end_date))
  }, 0)

  useEffect(() => {
    if (!editing) setDraft(task.name)
  }, [task.name, editing])

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus()
      inputRef.current?.select()
    }
  }, [editing])

  const commit = useCallback(async () => {
    const t = draft.trim()
    if (!t) {
      setDraft(task.name)
      setEditing(false)
      return
    }
    if (t !== task.name) await onRenameTask(task.id, t)
    setEditing(false)
  }, [draft, task.id, task.name, onRenameTask])

  return (
    <div
      className="flex items-center gap-2 border-b border-white/10 bg-white/[0.03] px-2"
      style={{ height: ROW_HEIGHT }}
    >
      <button
        type="button"
        aria-label={task.collapsed ? 'Expand' : 'Collapse'}
        className="text-[#e0e0e0] hover:text-white"
        onClick={() => onToggleCollapse(!task.collapsed)}
      >
        {task.collapsed ? '▸' : '▾'}
      </button>
      <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: task.color || '#ff3d3d' }} />
      {editing ? (
        <input
          ref={inputRef}
          type="text"
          className="min-w-0 flex-1 rounded border border-white/20 bg-[#1a1f2e] px-1.5 py-0.5 text-sm font-medium text-white outline-none focus:border-[#ff3d3d]"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => void commit()}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              void commit()
            }
          }}
          aria-label="Task name"
        />
      ) : (
        <button
          type="button"
          title="Click to rename task"
          className="min-w-0 flex-1 truncate text-left text-sm font-medium text-white hover:text-[#e0e0e0]"
          onClick={() => {
            setDraft(task.name)
            setEditing(true)
          }}
        >
          {task.name}
        </button>
      )}
      <span className="shrink-0 truncate text-[10px] text-[#e0e0e0]/60">{totalWd} working days</span>
    </div>
  )
}
