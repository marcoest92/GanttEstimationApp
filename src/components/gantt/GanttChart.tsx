import { useMemo, useId, useCallback, useState, useEffect } from 'react'
import { addCalendarDays, formatDateOnly, parseDateOnly, startOfDayLocal } from '../../lib/dates'
import { computeViewBounds, innerWidthForScale, timelineToX } from '../../lib/ganttLayout'
import { buildBarRectMap } from '../../lib/ganttGeometry'
import { countWorkingDays, endDateForWorkingDuration } from '../../lib/workingDays'
import type { Row, Subtask, Task, TimelineScale } from '../../types'
import { formatConflictTooltipMessage, type ResourceConflictDetail } from '../../lib/conflictDetection'
import { ROW_HEIGHT } from '../../types'
import { DependencyArrows } from './DependencyArrows'
import { GanttHeader } from './GanttHeader'
import { GanttRow } from './GanttRow'
import { WeekendColumns } from './WeekendColumns'

type Props = {
  tasks: Task[]
  rows: Row[]
  scale: TimelineScale
  resourcesById: Map<string, string>
  getSubtaskConflicts: (subtask: Subtask) => ResourceConflictDetail[]
  onUpdateSubtaskDates: (subtaskId: string, start: string, end: string) => void
  onSelectSubtask: (id: string) => void
}

type DragState = {
  subtaskId: string
  mode: 'move' | 'resize'
  originX: number
  start: Date
  end: Date
  previewStart?: Date
  previewEnd?: Date
}

export function GanttChart({
  tasks,
  rows,
  scale,
  resourcesById,
  getSubtaskConflicts,
  onUpdateSubtaskDates,
  onSelectSubtask,
}: Props) {
  const markerUid = useId().replace(/:/g, '')
  const { viewStart, viewEnd } = useMemo(() => computeViewBounds(tasks), [tasks])
  const innerWidth = useMemo(() => innerWidthForScale(scale, viewStart, viewEnd), [scale, viewStart, viewEnd])
  const svgHeight = rows.length * ROW_HEIGHT

  const [drag, setDrag] = useState<DragState | null>(null)

  const edges = useMemo(() => {
    const e: { from: string; to: string }[] = []
    for (const r of rows) {
      if (r.type !== 'subtask') continue
      for (const f of r.subtask.depends_on) e.push({ from: f, to: r.subtask.id })
    }
    return e
  }, [rows])

  const svgHeaderOffset = 0
  const barRects = useMemo(
    () => buildBarRectMap(rows, viewStart, viewEnd, innerWidth, svgHeaderOffset),
    [rows, viewStart, viewEnd, innerWidth],
  )

  const pxToDayDelta = useCallback(
    (dxPx: number) => {
      const t0 = startOfDayLocal(viewStart).getTime()
      const t1 = startOfDayLocal(addCalendarDays(viewEnd, 1)).getTime()
      const msPerPx = (t1 - t0) / innerWidth
      return Math.round((dxPx * msPerPx) / 86400000)
    },
    [viewStart, viewEnd, innerWidth],
  )

  useEffect(() => {
    const up = () => {
      setDrag((d) => {
        if (d?.previewStart && d.previewEnd) {
          onUpdateSubtaskDates(d.subtaskId, formatDateOnly(d.previewStart), formatDateOnly(d.previewEnd))
        }
        return null
      })
    }
    window.addEventListener('pointerup', up)
    return () => window.removeEventListener('pointerup', up)
  }, [onUpdateSubtaskDates])

  const onPointerBar = useCallback(
    (e: React.PointerEvent, subtaskId: string, mode: 'move' | 'resize') => {
      const row = rows.find((r) => r.type === 'subtask' && r.subtask.id === subtaskId)
      if (!row || row.type !== 'subtask') return
      const start = startOfDayLocal(parseDateOnly(row.subtask.start_date))
      const end = startOfDayLocal(parseDateOnly(row.subtask.end_date))
      ;(e.currentTarget as Element).setPointerCapture(e.pointerId)
      setDrag({ subtaskId, mode, originX: e.clientX, start, end })
    },
    [rows],
  )

  const onPointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!drag) return
      const dx = e.clientX - drag.originX
      const dd = pxToDayDelta(dx)
      if (drag.mode === 'move') {
        const wd = countWorkingDays(drag.start, drag.end)
        const ns = addCalendarDays(drag.start, dd)
        const ne = endDateForWorkingDuration(ns, wd)
        setDrag((d) => (d ? { ...d, previewStart: ns, previewEnd: ne } : d))
      } else {
        const ne = addCalendarDays(drag.end, dd)
        const ns = drag.start
        const fixed = ne < ns ? ns : ne
        setDrag((d) => (d ? { ...d, previewStart: ns, previewEnd: fixed } : d))
      }
    },
    [drag, pxToDayDelta],
  )

  const todayX = timelineToX(startOfDayLocal(new Date()), viewStart, viewEnd, innerWidth)

  const effectiveSubtask = (subId: string, fallback: Subtask) => {
    if (!drag || drag.subtaskId !== subId || !drag.previewStart || !drag.previewEnd) return fallback
    return {
      ...fallback,
      start_date: formatDateOnly(drag.previewStart),
      end_date: formatDateOnly(drag.previewEnd),
    }
  }

  return (
    <div className="flex min-w-0 shrink-0 flex-col" style={{ width: innerWidth }}>
      <GanttHeader scale={scale} viewStart={viewStart} viewEnd={viewEnd} innerWidth={innerWidth} />
      <svg
        width={innerWidth}
        height={svgHeight}
        className="block touch-none select-none"
        onPointerMove={onPointerMove}
      >
        <defs>
          <marker id={`arrow-${markerUid}`} markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
            <path d="M0,0 L8,4 L0,8 Z" fill="var(--color-accent)" />
          </marker>
        </defs>
        <WeekendColumns
          viewStart={viewStart}
          viewEnd={viewEnd}
          innerWidth={innerWidth}
          headerHeight={0}
          bodyHeight={svgHeight}
        />
        <line x1={todayX} x2={todayX} y1={0} y2={svgHeight} stroke="var(--color-accent)" strokeWidth={2} />
        {rows.map((row, i) => {
          if (row.type === 'task') {
            return (
              <GanttRow
                key={`t-${row.task.id}-${i}`}
                row={row}
                rowIndex={i}
                viewStart={viewStart}
                viewEnd={viewEnd}
                innerWidth={innerWidth}
                headerHeight={0}
                resourcesLabel=""
                conflictMessages={[]}
                onSelectSubtask={onSelectSubtask}
                onPointerBar={onPointerBar}
              />
            )
          }
          if (
            row.type === 'add_subtask' ||
            row.type === 'add_task' ||
            row.type === 'resources_section' ||
            row.type === 'resource_row' ||
            row.type === 'resource_input'
          ) {
            const y = i * ROW_HEIGHT
            const key =
              row.type === 'add_subtask'
                ? `a-${row.task.id}-${i}`
                : row.type === 'add_task'
                  ? `add-task-${i}`
                  : row.type === 'resources_section'
                    ? `res-sec-${i}`
                    : row.type === 'resource_row'
                      ? `res-${row.resource.id}-${i}`
                      : `res-in-${i}`
            return (
              <g key={key}>
                <rect x={0} y={y} width={innerWidth} height={ROW_HEIGHT} fill="none" />
              </g>
            )
          }
          const sub = effectiveSubtask(row.subtask.id, row.subtask)
          const syntheticRow = { type: 'subtask' as const, subtask: sub, task: row.task }
          const resNames = sub.resource_ids.map((id) => resourcesById.get(id) ?? '').filter(Boolean).join(', ')
          const conflictMessages = getSubtaskConflicts(sub).map(formatConflictTooltipMessage)
          return (
            <GanttRow
              key={sub.id}
              row={syntheticRow}
              rowIndex={i}
              viewStart={viewStart}
              viewEnd={viewEnd}
              innerWidth={innerWidth}
              headerHeight={0}
              resourcesLabel={resNames}
              conflictMessages={conflictMessages}
              onSelectSubtask={onSelectSubtask}
              onPointerBar={onPointerBar}
            />
          )
        })}
        <DependencyArrows rows={rows} edges={edges} barRects={barRects} markerId={`arrow-${markerUid}`} />
      </svg>
    </div>
  )
}
