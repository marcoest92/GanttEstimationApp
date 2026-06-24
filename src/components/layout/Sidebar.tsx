import { useCallback, useEffect, useState } from 'react'
import type { Project, Resource, Row } from '../../types'
import { ROW_HEIGHT } from '../../types'
import { ProjectSelector } from '../sidebar/ProjectSelector'
import { SubtaskRow } from '../sidebar/SubtaskRow'
import { TaskHeaderRow } from '../sidebar/TaskHeaderRow'

function TrashIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      <path d="M3 6h18" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
      <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <line x1="10" y1="11" x2="10" y2="17" />
      <line x1="14" y1="11" x2="14" y2="17" />
    </svg>
  )
}

type Props = {
  projects: Project[]
  projectId: string | null
  onProjectChange: (id: string) => void
  rows: Row[]
  resources: Resource[]
  resourcesExpanded: boolean
  onToggleResourcesExpanded: () => void
  onToggleTask: (taskId: string, collapsed: boolean) => void
  onAddSubtask: (taskId: string) => void
  onSelectSubtask: (subtaskId: string) => void
  onAddTask: () => void
  onRenameTask: (taskId: string, name: string) => void | Promise<void>
  onAddProject: () => void
  onCreateResource: (name: string) => Promise<Resource | null>
  onDeleteResource: (resourceId: string) => void | Promise<void>
}

export function Sidebar({
  projects,
  projectId,
  onProjectChange,
  rows,
  resources,
  resourcesExpanded,
  onToggleResourcesExpanded,
  onToggleTask,
  onAddSubtask,
  onSelectSubtask,
  onAddTask,
  onRenameTask,
  onAddProject,
  onCreateResource,
  onDeleteResource,
}: Props) {
  const [newResourceDraft, setNewResourceDraft] = useState('')

  useEffect(() => {
    setNewResourceDraft('')
  }, [projectId])

  const submitNewResource = useCallback(async () => {
    const t = newResourceDraft.trim()
    if (!t) return
    const created = await onCreateResource(t)
    if (created) setNewResourceDraft('')
  }, [newResourceDraft, onCreateResource])

  return (
    <aside className="flex shrink-0 flex-col border-r border-white/10 bg-[#222840]" style={{ width: 280 }}>
      <div className="sticky left-0 top-0 z-10 border-b border-white/10 bg-[#222840] p-3">
        <div className="flex items-end gap-2">
          <div className="min-w-0 flex-1">
            <ProjectSelector projects={projects} value={projectId} onChange={onProjectChange} />
          </div>
          <button
            type="button"
            onClick={onAddProject}
            aria-label="New project"
            title="New project"
            className="mb-px shrink-0 rounded-md border border-white/15 bg-[#1a1f2e] px-2 py-2 text-base leading-none text-[#e0e0e0] hover:bg-white/10 hover:text-white"
          >
            +
          </button>
        </div>
      </div>
      <div className="min-h-0 flex-1">
        {rows.map((row, index) => {
          if (row.type === 'task') {
            return (
              <TaskHeaderRow
                key={`t-${row.task.id}`}
                task={row.task}
                onToggleCollapse={(c) => onToggleTask(row.task.id, c)}
                onRenameTask={onRenameTask}
              />
            )
          }
          if (row.type === 'subtask') {
            return (
              <SubtaskRow
                key={row.subtask.id}
                subtask={row.subtask}
                task={row.task}
                resources={resources}
                onClick={() => onSelectSubtask(row.subtask.id)}
              />
            )
          }
          if (row.type === 'add_subtask') {
            return (
              <button
                key={`add-sub-${row.task.id}-${index}`}
                type="button"
                onClick={() => onAddSubtask(row.task.id)}
                className="flex w-full items-center border-b border-white/5 px-3 text-left text-sm text-[#e0e0e0] hover:bg-white/5 hover:text-white"
                style={{ height: ROW_HEIGHT }}
              >
                + Add subtask
              </button>
            )
          }
          if (row.type === 'resources_section') {
            return (
              <button
                key={`res-sec-${index}`}
                type="button"
                onClick={onToggleResourcesExpanded}
                className="flex w-full items-center justify-between border-b border-white/10 px-3 text-left hover:bg-white/[0.04]"
                style={{ height: ROW_HEIGHT }}
              >
                <span className="text-xs font-medium uppercase tracking-wide text-[#e0e0e0]/80">RESOURCES</span>
                <span className="text-[#e0e0e0]/80" aria-hidden>
                  {resourcesExpanded ? '▾' : '▸'}
                </span>
              </button>
            )
          }
          if (row.type === 'resource_row') {
            return (
              <div
                key={row.resource.id}
                className="group flex items-center gap-2 border-b border-white/5 px-3 hover:bg-white/[0.03]"
                style={{ height: ROW_HEIGHT }}
              >
                <span className="min-w-0 flex-1 truncate text-sm text-white">{row.resource.name}</span>
                <button
                  type="button"
                  aria-label={`Delete ${row.resource.name}`}
                  title="Delete resource"
                  className="shrink-0 rounded p-1 text-[#e0e0e0]/50 opacity-0 transition hover:bg-red-500/20 hover:text-red-300 group-hover:opacity-100"
                  onClick={(e) => {
                    e.stopPropagation()
                    void onDeleteResource(row.resource.id)
                  }}
                >
                  <TrashIcon className="h-4 w-4" />
                </button>
              </div>
            )
          }
          if (row.type === 'resource_input') {
            return (
              <div
                key={`res-input-${index}`}
                className="flex items-center border-b border-white/5 px-3"
                style={{ height: ROW_HEIGHT }}
              >
                <input
                  type="text"
                  value={newResourceDraft}
                  onChange={(e) => setNewResourceDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      void submitNewResource()
                    }
                  }}
                  placeholder="New resource..."
                  className="w-full bg-transparent text-sm text-white outline-none placeholder:text-[#e0e0e0]/45"
                  aria-label="New resource name"
                />
              </div>
            )
          }
          return (
            <button
              key="add-task-row"
              type="button"
              onClick={onAddTask}
              disabled={!projectId}
              className="flex w-full items-center gap-2 border-b border-white/10 px-2 text-left text-sm text-[#e0e0e0] hover:bg-white/[0.04] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
              style={{ height: ROW_HEIGHT }}
            >
              <span className="w-5 shrink-0 text-center text-base leading-none">+</span>
              <span>Add Task</span>
            </button>
          )
        })}
      </div>
    </aside>
  )
}
