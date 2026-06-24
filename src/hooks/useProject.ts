import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import {
  findResourceConflict,
  getSubtaskResourceConflicts,
  type AssignmentSpan,
} from '../lib/conflictDetection'
import { formatDateOnly, parseDateOnly } from '../lib/dates'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import type { Project, Resource, Subtask, Task } from '../types'

type DbTask = Omit<Task, 'subtasks'>
type DbSubtask = Omit<Subtask, 'resource_ids' | 'depends_on'>

function emptyTasks(): Task[] {
  return []
}

function toSubtask(
  row: DbSubtask,
  resourceIds: string[],
  dependsOn: string[],
): Subtask {
  return {
    id: row.id,
    task_id: row.task_id,
    name: row.name,
    start_date: row.start_date,
    end_date: row.end_date,
    progress: row.progress,
    order_index: row.order_index,
    created_at: row.created_at,
    resource_ids: resourceIds,
    depends_on: dependsOn,
  }
}

export function useProject() {
  const { user, signOut } = useAuth()
  const [projects, setProjects] = useState<Project[]>([])
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null)
  const [tasks, setTasks] = useState<Task[]>(emptyTasks)
  const [resources, setResources] = useState<Resource[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const selectedProject = useMemo(
    () => projects.find((p) => p.id === selectedProjectId) ?? null,
    [projects, selectedProjectId],
  )

  const isProjectOwner = useMemo(
    () => Boolean(user && selectedProject && selectedProject.owner_id === user.id),
    [user, selectedProject],
  )

  const assignmentSpans: AssignmentSpan[] = useMemo(() => {
    const spans: AssignmentSpan[] = []
    for (const t of tasks) {
      for (const s of t.subtasks) {
        const start = parseDateOnly(s.start_date)
        const end = parseDateOnly(s.end_date)
        for (const rid of s.resource_ids) {
          spans.push({
            subtaskId: s.id,
            subtaskName: s.name,
            start,
            end,
            resourceId: rid,
          })
        }
      }
    }
    return spans
  }, [tasks])

  const refreshProjects = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setError('Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local')
      return
    }
    setLoading(true)
    setError(null)
    const { data, error: e } = await supabase.from('projects').select('*').order('created_at', { ascending: false })
    setLoading(false)
    if (e) {
      setError(e.message)
      return
    }
    setProjects(data ?? [])
  }, [])

  const loadTasksForProject = useCallback(async (projectId: string) => {
    if (!supabase) return
    setLoading(true)
    setError(null)
    const { data: taskRows, error: e1 } = await supabase
      .from('tasks')
      .select('*')
      .eq('project_id', projectId)
      .order('order_index', { ascending: true })
    if (e1) {
      setError(e1.message)
      setLoading(false)
      return
    }
    const typedTasks = (taskRows ?? []) as DbTask[]
    const taskIds = typedTasks.map((t) => t.id)
    const { data: subRows, error: e2 } =
      taskIds.length > 0
        ? await supabase.from('subtasks').select('*').in('task_id', taskIds).order('order_index', { ascending: true })
        : { data: [], error: null }
    if (e2) {
      setError(e2.message)
      setLoading(false)
      return
    }
    const typedSubs = (subRows ?? []) as DbSubtask[]
    const subIds = typedSubs.map((s) => s.id)
    const { data: resRows, error: e3 } = await supabase
      .from('resources')
      .select('*')
      .eq('project_id', projectId)
      .order('name', { ascending: true })
    if (e3) {
      setError(e3.message)
      setLoading(false)
      return
    }
    setResources((resRows ?? []) as Resource[])

    const resBySub = new Map<string, string[]>()
    if (subIds.length > 0) {
      const { data: sr, error: e4 } = await supabase.from('subtask_resources').select('*').in('subtask_id', subIds)
      if (e4) {
        setError(e4.message)
        setLoading(false)
        return
      }
      for (const row of sr ?? []) {
        const sid = (row as { subtask_id: string }).subtask_id
        const rid = (row as { resource_id: string }).resource_id
        if (!resBySub.has(sid)) resBySub.set(sid, [])
        resBySub.get(sid)!.push(rid)
      }
    }

    const depends = new Map<string, string[]>()
    if (subIds.length > 0) {
      const { data: depRows, error: e5 } = await supabase
        .from('subtask_dependencies')
        .select('*')
        .in('from_subtask_id', subIds)
        .in('to_subtask_id', subIds)
      if (e5) {
        setError(e5.message)
        setLoading(false)
        return
      }
      for (const d of depRows ?? []) {
        const from = (d as { from_subtask_id: string }).from_subtask_id
        const to = (d as { to_subtask_id: string }).to_subtask_id
        if (!depends.has(to)) depends.set(to, [])
        depends.get(to)!.push(from)
      }
    }

    const subsByTask = new Map<string, Subtask[]>()
    for (const st of typedSubs) {
      const merged = toSubtask(st, resBySub.get(st.id) ?? [], depends.get(st.id) ?? [])
      if (!subsByTask.has(st.task_id)) subsByTask.set(st.task_id, [])
      subsByTask.get(st.task_id)!.push(merged)
    }

    const mergedTasks: Task[] = typedTasks.map((t) => ({
      ...t,
      subtasks: subsByTask.get(t.id) ?? [],
    }))
    setTasks(mergedTasks)
    setLoading(false)
  }, [])

  useEffect(() => {
    void refreshProjects()
  }, [refreshProjects])

  useEffect(() => {
    if (!selectedProjectId && projects[0]) setSelectedProjectId(projects[0].id)
  }, [projects, selectedProjectId])

  useEffect(() => {
    if (selectedProjectId) void loadTasksForProject(selectedProjectId)
    else setTasks(emptyTasks())
  }, [selectedProjectId, loadTasksForProject])

  const createProject = useCallback(
    async (name: string) => {
      if (!supabase || !user) return null
      const { data, error: e } = await supabase
        .from('projects')
        .insert({ name, owner_id: user.id })
        .select('*')
        .single()
      if (e) {
        setError(e.message)
        return null
      }
      await refreshProjects()
      setSelectedProjectId(data.id)
      return data as Project
    },
    [refreshProjects, user],
  )

  const updateProjectName = useCallback(
    async (name: string) => {
      if (!supabase || !selectedProjectId) return
      const trimmed = name.trim()
      if (!trimmed) return
      const { error: e } = await supabase.from('projects').update({ name: trimmed }).eq('id', selectedProjectId)
      if (e) {
        setError(e.message)
        return
      }
      setProjects((prev) => prev.map((p) => (p.id === selectedProjectId ? { ...p, name: trimmed } : p)))
    },
    [selectedProjectId],
  )

  const createTask = useCallback(async () => {
    if (!supabase || !selectedProjectId) return
    const max = tasks.reduce((m, t) => Math.max(m, t.order_index), -1)
    const { error: e } = await supabase
      .from('tasks')
      .insert({ project_id: selectedProjectId, name: 'New task', order_index: max + 1 })
    if (e) setError(e.message)
    else await loadTasksForProject(selectedProjectId)
  }, [selectedProjectId, tasks, loadTasksForProject])

  const toggleTaskCollapsed = useCallback(
    async (taskId: string, collapsed: boolean) => {
      if (!supabase || !selectedProjectId) return
      const { error: e } = await supabase.from('tasks').update({ collapsed }).eq('id', taskId)
      if (e) setError(e.message)
      else await loadTasksForProject(selectedProjectId)
    },
    [selectedProjectId, loadTasksForProject],
  )

  const updateTaskColor = useCallback(
    async (taskId: string, color: string) => {
      if (!supabase || !selectedProjectId) return
      const { error: e } = await supabase.from('tasks').update({ color }).eq('id', taskId)
      if (e) setError(e.message)
      else await loadTasksForProject(selectedProjectId)
    },
    [selectedProjectId, loadTasksForProject],
  )

  const updateTaskName = useCallback(
    async (taskId: string, name: string) => {
      if (!supabase || !selectedProjectId) return
      const trimmed = name.trim()
      if (!trimmed) return
      const { error: e } = await supabase.from('tasks').update({ name: trimmed }).eq('id', taskId)
      if (e) setError(e.message)
      else await loadTasksForProject(selectedProjectId)
    },
    [selectedProjectId, loadTasksForProject],
  )

  const createSubtask = useCallback(
    async (taskId: string) => {
      if (!supabase || !selectedProjectId) return
      const task = tasks.find((t) => t.id === taskId)
      const max = task?.subtasks.reduce((m, s) => Math.max(m, s.order_index), -1) ?? -1
      const start = formatDateOnly(new Date())
      const end = formatDateOnly(new Date())
      const { error: e } = await supabase
        .from('subtasks')
        .insert({
          task_id: taskId,
          name: 'New subtask',
          start_date: start,
          end_date: end,
          order_index: max + 1,
        })
      if (e) setError(e.message)
      else await loadTasksForProject(selectedProjectId)
    },
    [selectedProjectId, tasks, loadTasksForProject],
  )

  const updateSubtask = useCallback(
    async (patch: Partial<Subtask> & { id: string }) => {
      if (!supabase || !selectedProjectId) return
      const { id, resource_ids, depends_on, ...rest } = patch
      const dbPatch: Record<string, unknown> = { ...rest }
      delete dbPatch.resource_ids
      delete dbPatch.depends_on
      if (Object.keys(dbPatch).length > 0) {
        const { error: e } = await supabase.from('subtasks').update(dbPatch).eq('id', id)
        if (e) {
          setError(e.message)
          return
        }
      }
      if (resource_ids) {
        const { error: e } = await supabase.from('subtask_resources').delete().eq('subtask_id', id)
        if (e) {
          setError(e.message)
          return
        }
        if (resource_ids.length > 0) {
          const { error: e2 } = await supabase
            .from('subtask_resources')
            .insert(resource_ids.map((resource_id) => ({ subtask_id: id, resource_id })))
          if (e2) {
            setError(e2.message)
            return
          }
        }
      }
      if (depends_on) {
        const { error: e } = await supabase.from('subtask_dependencies').delete().eq('to_subtask_id', id)
        if (e) {
          setError(e.message)
          return
        }
        const rows = depends_on.map((from_subtask_id) => ({ from_subtask_id, to_subtask_id: id }))
        if (rows.length > 0) {
          const { error: e2 } = await supabase.from('subtask_dependencies').insert(rows)
          if (e2) {
            setError(e2.message)
            return
          }
        }
      }
      await loadTasksForProject(selectedProjectId)
    },
    [selectedProjectId, loadTasksForProject],
  )

  const deleteSubtask = useCallback(
    async (subtaskId: string) => {
      if (!supabase || !selectedProjectId) return
      const { error: e } = await supabase.from('subtasks').delete().eq('id', subtaskId)
      if (e) setError(e.message)
      else await loadTasksForProject(selectedProjectId)
    },
    [selectedProjectId, loadTasksForProject],
  )

  const createResource = useCallback(
    async (name: string) => {
      if (!supabase || !selectedProjectId) return null
      const trimmed = name.trim()
      if (!trimmed) return null
      const { data, error: e } = await supabase
        .from('resources')
        .insert({ project_id: selectedProjectId, name: trimmed })
        .select('*')
        .single()
      if (e) {
        setError(e.message)
        return null
      }
      await loadTasksForProject(selectedProjectId)
      return data as Resource
    },
    [selectedProjectId, loadTasksForProject],
  )

  const deleteResource = useCallback(
    async (resourceId: string) => {
      if (!supabase || !selectedProjectId) return
      const { error: e } = await supabase.from('resources').delete().eq('id', resourceId)
      if (e) setError(e.message)
      else await loadTasksForProject(selectedProjectId)
    },
    [selectedProjectId, loadTasksForProject],
  )

  const tryAssignResource = useCallback(
    (
      subtaskId: string,
      resourceId: string,
      start: Date,
      end: Date,
    ): { ok: true } | { ok: false; message: string } => {
      const resource = resources.find((r) => r.id === resourceId)
      const conflict = findResourceConflict(
        { start, end, resourceId, excludeSubtaskId: subtaskId },
        assignmentSpans,
      )
      if (conflict) {
        const msg = `${resource?.name ?? 'Resource'} is already assigned to ${conflict.subtaskName} from ${formatDateOnly(conflict.start)} to ${formatDateOnly(conflict.end)}`
        return { ok: false, message: msg }
      }
      return { ok: true }
    },
    [assignmentSpans, resources],
  )

  const addResourceToSubtask = useCallback(
    async (subtaskId: string, resourceId: string) => {
      const sub = tasks.flatMap((t) => t.subtasks).find((s) => s.id === subtaskId)
      if (!sub || !supabase || !selectedProjectId) return { ok: false as const, message: 'Missing subtask' }
      const start = parseDateOnly(sub.start_date)
      const end = parseDateOnly(sub.end_date)
      const check = tryAssignResource(subtaskId, resourceId, start, end)
      if (!check.ok) return check
      const { error: e } = await supabase.from('subtask_resources').insert({ subtask_id: subtaskId, resource_id: resourceId })
      if (e) {
        setError(e.message)
        return { ok: false as const, message: e.message }
      }
      await loadTasksForProject(selectedProjectId)
      return { ok: true as const }
    },
    [tasks, selectedProjectId, tryAssignResource, loadTasksForProject],
  )

  const removeResourceFromSubtask = useCallback(
    async (subtaskId: string, resourceId: string) => {
      if (!supabase || !selectedProjectId) return
      const { error: e } = await supabase
        .from('subtask_resources')
        .delete()
        .eq('subtask_id', subtaskId)
        .eq('resource_id', resourceId)
      if (e) setError(e.message)
      else await loadTasksForProject(selectedProjectId)
    },
    [selectedProjectId, loadTasksForProject],
  )

  const resourceNamesById = useMemo(
    () => new Map(resources.map((r) => [r.id, r.name])),
    [resources],
  )

  const getSubtaskConflicts = useCallback(
    (subtask: Subtask) => getSubtaskResourceConflicts(subtask, assignmentSpans, resourceNamesById),
    [assignmentSpans, resourceNamesById],
  )

  const subtaskHasResourceConflict = useCallback(
    (subtask: Subtask): boolean => getSubtaskConflicts(subtask).length > 0,
    [getSubtaskConflicts],
  )

  return {
    isConfigured: isSupabaseConfigured,
    userEmail: user?.email ?? null,
    signOut,
    isProjectOwner,
    projects,
    selectedProjectId,
    setSelectedProjectId,
    selectedProject,
    tasks,
    resources,
    loading,
    error,
    setError,
    refreshProjects,
    loadTasksForProject,
    createProject,
    updateProjectName,
    createTask,
    toggleTaskCollapsed,
    updateTaskColor,
    updateTaskName,
    createSubtask,
    updateSubtask,
    deleteSubtask,
    createResource,
    deleteResource,
    addResourceToSubtask,
    removeResourceFromSubtask,
    tryAssignResource,
    subtaskHasResourceConflict,
    getSubtaskConflicts,
    assignmentSpans,
  }
}
