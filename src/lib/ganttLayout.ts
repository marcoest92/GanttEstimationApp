import {
  addCalendarDays,
  endOfMonth,
  startOfIsoWeek,
  startOfMonth,
  startOfDayLocal,
} from './dates'
import type { Task, TimelineScale } from '../types'

export const GANTT_HEADER_HEIGHT = 44

export function computeViewBounds(tasks: Task[]): { viewStart: Date; viewEnd: Date } {
  const today = startOfDayLocal(new Date())
  let min = today
  let max = addCalendarDays(today, 30)
  for (const t of tasks) {
    for (const s of t.subtasks) {
      const a = new Date(s.start_date + 'T12:00:00')
      const b = new Date(s.end_date + 'T12:00:00')
      if (a < min) min = startOfDayLocal(a)
      if (b > max) max = startOfDayLocal(b)
    }
  }
  return { viewStart: addCalendarDays(startOfDayLocal(min), -7), viewEnd: addCalendarDays(startOfDayLocal(max), 14) }
}

export function innerWidthForScale(scale: TimelineScale, viewStart: Date, viewEnd: Date): number {
  const t0 = startOfDayLocal(viewStart).getTime()
  const t1 = startOfDayLocal(addCalendarDays(viewEnd, 1)).getTime()
  const days = Math.max(1, Math.ceil((t1 - t0) / 86400000))
  if (scale === 'day') return days * 36
  if (scale === 'week') return Math.max(1, Math.ceil(days / 7)) * 140
  let months = 0
  const d = startOfMonth(viewStart)
  const end = startOfMonth(viewEnd)
  const cursor = new Date(d)
  while (cursor <= end) {
    months++
    cursor.setMonth(cursor.getMonth() + 1)
  }
  return Math.max(months, 1) * 160
}

export function timelineToX(d: Date, viewStart: Date, viewEnd: Date, innerWidth: number): number {
  const t0 = startOfDayLocal(viewStart).getTime()
  const t1 = startOfDayLocal(addCalendarDays(viewEnd, 1)).getTime()
  const ms = startOfDayLocal(d).getTime()
  const p = (ms - t0) / (t1 - t0)
  return p * innerWidth
}

export function monthStartsBetween(viewStart: Date, viewEnd: Date): Date[] {
  const out: Date[] = []
  const c = startOfMonth(viewStart)
  const end = endOfMonth(viewEnd)
  const x = new Date(c)
  while (x <= end) {
    out.push(new Date(x))
    x.setMonth(x.getMonth() + 1)
  }
  return out
}

export function isoWeekNumber(d: Date): number {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
  const dayNum = date.getUTCDay() || 7
  date.setUTCDate(date.getUTCDate() + 4 - dayNum)
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1))
  return Math.ceil(((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7)
}

export function formatHeaderCell(scale: TimelineScale, d: Date): string {
  if (scale === 'day') return String(d.getDate())
  if (scale === 'week') return `W${isoWeekNumber(d)}`
  return d.toLocaleDateString(undefined, { month: 'short', year: '2-digit' })
}

export function headerColumns(scale: TimelineScale, viewStart: Date, viewEnd: Date): { start: Date; label: string }[] {
  const out: { start: Date; label: string }[] = []
  if (scale === 'day') {
    let x = startOfDayLocal(viewStart)
    const end = startOfDayLocal(viewEnd)
    while (x <= end) {
      out.push({ start: new Date(x), label: formatHeaderCell(scale, x) })
      x = addCalendarDays(x, 1)
    }
    return out
  }
  if (scale === 'week') {
    let x = startOfIsoWeek(viewStart)
    const end = startOfDayLocal(viewEnd)
    while (x <= end) {
      out.push({ start: new Date(x), label: formatHeaderCell(scale, x) })
      x = addCalendarDays(x, 7)
    }
    return out
  }
  for (const m of monthStartsBetween(viewStart, viewEnd)) {
    out.push({ start: m, label: formatHeaderCell(scale, m) })
  }
  return out
}

export function columnWidthForHeader(
  colStart: Date,
  nextStart: Date | null,
  innerWidth: number,
  viewStart: Date,
  viewEnd: Date,
): number {
  const x0 = timelineToX(colStart, viewStart, viewEnd, innerWidth)
  if (!nextStart) return Math.max(8, innerWidth - x0)
  const x1 = timelineToX(nextStart, viewStart, viewEnd, innerWidth)
  return Math.max(8, x1 - x0)
}
