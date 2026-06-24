import { formatDateOnly, parseDateOnly } from './dates'
import type { Subtask } from '../types'

export type ResourceConflictDetail = {
  resourceId: string
  resourceName: string
  otherSubtaskName: string
  start: string
  end: string
}

export function formatConflictTooltipMessage(
  c: Pick<ResourceConflictDetail, 'resourceName' | 'otherSubtaskName' | 'start' | 'end'>,
): string {
  return `${c.resourceName} is also assigned to ${c.otherSubtaskName} from ${c.start} to ${c.end}`
}

export function formatConflictToastMessage(
  c: Pick<ResourceConflictDetail, 'resourceName' | 'otherSubtaskName' | 'start' | 'end'>,
): string {
  return `⚠ Conflict: ${c.resourceName} is also assigned to ${c.otherSubtaskName} from ${c.start} to ${c.end}`
}

export function hasConflict(
  candidate: { start: Date; end: Date },
  existing: { start: Date; end: Date },
): boolean {
  const cs = formatDateOnly(candidate.start)
  const ce = formatDateOnly(candidate.end)
  const es = formatDateOnly(existing.start)
  const ee = formatDateOnly(existing.end)
  return cs < ee && ce > es
}

export type AssignmentSpan = {
  subtaskId: string
  subtaskName: string
  start: Date
  end: Date
  resourceId: string
}

/** Returns conflicting assignment for resourceId if adding candidate would overlap. */
export function findResourceConflict(
  candidate: { start: Date; end: Date; resourceId: string; excludeSubtaskId?: string },
  assignments: AssignmentSpan[],
): AssignmentSpan | undefined {
  return assignments.find(
    (a) =>
      a.resourceId === candidate.resourceId &&
      a.subtaskId !== candidate.excludeSubtaskId &&
      hasConflict(candidate, a),
  )
}

export function getSubtaskResourceConflicts(
  subtask: Pick<Subtask, 'id' | 'start_date' | 'end_date' | 'resource_ids'>,
  assignments: AssignmentSpan[],
  resourceNames: Map<string, string>,
): ResourceConflictDetail[] {
  const start = parseDateOnly(subtask.start_date)
  const end = parseDateOnly(subtask.end_date)
  const conflicts: ResourceConflictDetail[] = []
  for (const rid of subtask.resource_ids) {
    const conflict = findResourceConflict(
      { start, end, resourceId: rid, excludeSubtaskId: subtask.id },
      assignments,
    )
    if (conflict) {
      conflicts.push({
        resourceId: rid,
        resourceName: resourceNames.get(rid) ?? 'Resource',
        otherSubtaskName: conflict.subtaskName,
        start: formatDateOnly(conflict.start),
        end: formatDateOnly(conflict.end),
      })
    }
  }
  return conflicts
}
