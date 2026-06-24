import { useMemo } from 'react'
import type { Resource, Row, Task } from '../types'

/** Task block only: task headers, subtasks, add-subtask links (no add-task, no resources). */
export function buildTaskRows(tasks: Task[]): Row[] {
  return tasks.flatMap((task) => [
    { type: 'task' as const, task },
    ...(task.collapsed
      ? []
      : [
          ...task.subtasks.map((subtask) => ({
            type: 'subtask' as const,
            subtask,
            task,
          })),
          { type: 'add_subtask' as const, task },
        ]),
  ])
}

export function buildLayoutRows(
  tasks: Task[],
  resources: Resource[],
  projectId: string | null,
  resourcesExpanded: boolean,
): Row[] {
  const taskPart = buildTaskRows(tasks)
  const addTask: Row = { type: 'add_task' as const }
  if (!projectId) {
    return [...taskPart, addTask]
  }
  const resourceBlock: Row[] = [
    { type: 'resources_section' as const },
    ...(resourcesExpanded
      ? [
          ...resources.map((resource) => ({ type: 'resource_row' as const, resource })),
          { type: 'resource_input' as const },
        ]
      : []),
  ]
  return [...taskPart, addTask, ...resourceBlock]
}

export function useLayoutRows(
  tasks: Task[],
  resources: Resource[],
  projectId: string | null,
  resourcesExpanded: boolean,
): Row[] {
  return useMemo(
    () => buildLayoutRows(tasks, resources, projectId, resourcesExpanded),
    [tasks, resources, projectId, resourcesExpanded],
  )
}
