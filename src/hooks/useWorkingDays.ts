import { useCallback } from 'react'
import {
  addWorkingDays,
  countWorkingDays,
  endDateForWorkingDuration,
  workingDaysFromUnits,
} from '../lib/workingDays'

export function useWorkingDays() {
  const add = useCallback((start: Date, days: number) => addWorkingDays(start, days), [])
  const count = useCallback((start: Date, end: Date) => countWorkingDays(start, end), [])
  const endForDuration = useCallback(
    (start: Date, workingDayCount: number) => endDateForWorkingDuration(start, workingDayCount),
    [],
  )
  const unitsToWorking = useCallback(
    (value: number, unit: 'day' | 'week' | 'month') => workingDaysFromUnits(value, unit),
    [],
  )
  return { addWorkingDays: add, countWorkingDays: count, endDateForWorkingDuration: endForDuration, workingDaysFromUnits: unitsToWorking }
}
