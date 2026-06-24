import { addCalendarDays, parseDateOnly, startOfDayLocal } from './dates'
import { timelineToX } from './ganttLayout'
import type { Row, Subtask } from '../types'
import { ROW_HEIGHT } from '../types'

export const GANTT_BAR_HEIGHT = 36

export function subtaskBarLayout(
  sub: Subtask,
  rowIndex: number,
  viewStart: Date,
  viewEnd: Date,
  innerWidth: number,
  headerHeight: number,
): { x0: number; w: number; barY: number; barH: number } {
  const start = startOfDayLocal(parseDateOnly(sub.start_date))
  const end = startOfDayLocal(parseDateOnly(sub.end_date))
  const x0 = timelineToX(start, viewStart, viewEnd, innerWidth)
  const x1 = timelineToX(addCalendarDays(end, 1), viewStart, viewEnd, innerWidth)
  const w = Math.max(6, x1 - x0)
  const y = headerHeight + rowIndex * ROW_HEIGHT
  const barH = GANTT_BAR_HEIGHT
  const barY = y + (ROW_HEIGHT - barH) / 2
  return { x0, w, barY, barH }
}

export function buildBarRectMap(
  rows: Row[],
  viewStart: Date,
  viewEnd: Date,
  innerWidth: number,
  headerHeight: number,
): Map<string, { x: number; y: number; w: number; h: number }> {
  const m = new Map<string, { x: number; y: number; w: number; h: number }>()
  rows.forEach((row, i) => {
    if (row.type !== 'subtask') return
    const { x0, w, barY, barH } = subtaskBarLayout(row.subtask, i, viewStart, viewEnd, innerWidth, headerHeight)
    m.set(row.subtask.id, { x: x0, y: barY + barH / 2, w, h: barH })
  })
  return m
}
