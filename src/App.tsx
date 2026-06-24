import { useCallback, useEffect, useMemo, useState } from 'react'
import { AuthGuard } from './components/AuthGuard'
import { GanttChart } from './components/gantt/GanttChart'
import { Sidebar } from './components/layout/Sidebar'
import { TopBar } from './components/layout/TopBar'
import { AuthProvider } from './context/AuthContext'
import { EditSubtaskPanel } from './components/panels/EditSubtaskPanel'
import { MembersPanel } from './components/panels/MembersPanel'
import { ConflictToast } from './components/ui/ConflictToast'
import { useLayoutRows } from './hooks/useGanttRows'
import { useProject } from './hooks/useProject'
import { formatConflictToastMessage } from './lib/conflictDetection'
import type { TimelineScale } from './types'

function AppContent() {
  const project = useProject()
  const [resourcesExpanded, setResourcesExpanded] = useState(true)
  const rows = useLayoutRows(
    project.tasks,
    project.resources,
    project.selectedProjectId,
    resourcesExpanded,
  )
  const [scale, setScale] = useState<TimelineScale>('day')
  const [editSubtaskId, setEditSubtaskId] = useState<string | null>(null)
  const [membersOpen, setMembersOpen] = useState(false)
  const [conflictToast, setConflictToast] = useState<string | null>(null)

  const editTarget = useMemo(() => {
    if (!editSubtaskId) return null
    for (const t of project.tasks) {
      const s = t.subtasks.find((x) => x.id === editSubtaskId)
      if (s) return { task: t, subtask: s }
    }
    return null
  }, [editSubtaskId, project.tasks])

  const resourcesById = useMemo(
    () => new Map(project.resources.map((r) => [r.id, r.name])),
    [project.resources],
  )

  useEffect(() => {
    if (!conflictToast) return
    const timer = window.setTimeout(() => setConflictToast(null), 4000)
    return () => window.clearTimeout(timer)
  }, [conflictToast])

  useEffect(() => {
    setMembersOpen(false)
  }, [project.selectedProjectId])

  const onUpdateSubtaskDates = useCallback(
    (subtaskId: string, start: string, end: string) => {
      void project.updateSubtask({ id: subtaskId, start_date: start, end_date: end })
      for (const t of project.tasks) {
        const sub = t.subtasks.find((s) => s.id === subtaskId)
        if (!sub) continue
        const conflicts = project.getSubtaskConflicts({ ...sub, start_date: start, end_date: end })
        if (conflicts.length > 0) {
          setConflictToast(formatConflictToastMessage(conflicts[0]))
        }
        break
      }
    },
    [project],
  )

  const onAddProject = useCallback(() => {
    const name = window.prompt('Project name')
    if (name?.trim()) void project.createProject(name.trim())
  }, [project])

  if (!project.isConfigured) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#1a1f2e] px-6 text-center text-[#e0e0e0]">
        <p className="font-heading text-3xl uppercase text-white">Supabase</p>
        <p className="max-w-md text-sm">{project.error ?? 'Create .env.local with VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY, then restart the dev server.'}</p>
      </div>
    )
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#1a1f2e]">
      <ConflictToast message={conflictToast} />
      <TopBar
        projectId={project.selectedProjectId}
        projectName={project.selectedProject?.name ?? 'Project'}
        onRenameProject={project.updateProjectName}
        scale={scale}
        onScaleChange={setScale}
        userEmail={project.userEmail}
        onSignOut={project.signOut}
        showMembersButton={project.isProjectOwner && Boolean(project.selectedProjectId)}
        onOpenMembers={() => {
          setEditSubtaskId(null)
          setMembersOpen(true)
        }}
      />
      {project.error ? (
        <div className="border-b border-red-500/40 bg-red-950/40 px-4 py-2 text-sm text-red-200">{project.error}</div>
      ) : null}
      <div className="relative flex min-h-0 flex-1">
        <div className="flex min-h-0 flex-1 overflow-auto" style={{ display: 'flex' }}>
          <Sidebar
            projects={project.projects}
            projectId={project.selectedProjectId}
            onProjectChange={project.setSelectedProjectId}
            rows={rows}
            resources={project.resources}
            resourcesExpanded={resourcesExpanded}
            onToggleResourcesExpanded={() => setResourcesExpanded((v) => !v)}
            onToggleTask={project.toggleTaskCollapsed}
            onAddSubtask={project.createSubtask}
            onSelectSubtask={setEditSubtaskId}
            onAddTask={project.createTask}
            onRenameTask={project.updateTaskName}
            onAddProject={onAddProject}
            onCreateResource={project.createResource}
            onDeleteResource={project.deleteResource}
          />
          <GanttChart
            tasks={project.tasks}
            rows={rows}
            scale={scale}
            resourcesById={resourcesById}
            getSubtaskConflicts={project.getSubtaskConflicts}
            onUpdateSubtaskDates={onUpdateSubtaskDates}
            onSelectSubtask={setEditSubtaskId}
          />
        </div>
        {membersOpen && project.selectedProjectId && project.isProjectOwner ? (
          <MembersPanel projectId={project.selectedProjectId} onClose={() => setMembersOpen(false)} />
        ) : null}
        {editTarget ? (
          <EditSubtaskPanel
            task={editTarget.task}
            subtask={editTarget.subtask}
            resources={project.resources}
            onClose={() => setEditSubtaskId(null)}
            onSaveSubtask={project.updateSubtask}
            onTaskColor={project.updateTaskColor}
            onDelete={async (id) => {
              await project.deleteSubtask(id)
              setEditSubtaskId(null)
            }}
            onAddResource={project.createResource}
            onAddResourceToSubtask={project.addResourceToSubtask}
            onRemoveResourceFromSubtask={project.removeResourceFromSubtask}
          />
        ) : null}
      </div>
    </div>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <AuthGuard>
        <AppContent />
      </AuthGuard>
    </AuthProvider>
  )
}
