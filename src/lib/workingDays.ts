export const DAYS_PER_WEEK = 5
export const DAYS_PER_MONTH = 22

export function isWeekend(d: Date): boolean {
  const day = d.getDay()
  return day === 0 || day === 6
}

export function startOfDay(d: Date): Date {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x
}

/** Add N working days forward from start (Mon–Fri). N=0 returns start normalized to local midnight. */
export function addWorkingDays(start: Date, days: number): Date {
  const d = startOfDay(start)
  let left = days
  while (left > 0) {
    d.setDate(d.getDate() + 1)
    if (!isWeekend(d)) left--
  }
  return d
}

/** Inclusive count of Mon–Fri days from start through end (date-only). */
export function countWorkingDays(start: Date, end: Date): number {
  const s = startOfDay(start)
  const e = startOfDay(end)
  if (e < s) return 0
  let c = 0
  const d = new Date(s)
  while (d <= e) {
    if (!isWeekend(d)) c++
    d.setDate(d.getDate() + 1)
  }
  return c
}

/** End date (inclusive) for a span of `workingDayCount` working days starting at `start`. */
export function endDateForWorkingDuration(start: Date, workingDayCount: number): Date {
  if (workingDayCount <= 1) return startOfDay(start)
  return addWorkingDays(start, workingDayCount - 1)
}

export function workingDaysFromUnits(value: number, unit: 'day' | 'week' | 'month'): number {
  if (unit === 'day') return Math.max(1, Math.round(value))
  if (unit === 'week') return Math.max(1, Math.round(value * DAYS_PER_WEEK))
  return Math.max(1, Math.round(value * DAYS_PER_MONTH))
}
