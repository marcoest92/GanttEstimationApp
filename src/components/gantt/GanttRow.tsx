import { addCalendarDays, startOfDayLocal } from '../../lib/dates'
import { timelineToX } from '../../lib/ganttLayout'
import type { Row } from '../../types'
import { ROW_HEIGHT } from '../../types'
import { ConflictWarningIcon } from './ConflictWarningIcon'

type GanttDataRow = Extract<Row, { type: 'task' }> | Extract<Row, { type: 'subtask' }>

type Props = {
  row: GanttDataRow
  rowIndex: number
  viewStart: Date
  viewEnd: Date
  innerWidth: number
  headerHeight: number
  resourcesLabel: string
  conflictMessages: string[]
  onSelectSubtask: (id: string) => void
  onPointerBar: (e: React.PointerEvent, subtaskId: string, mode: 'move' | 'resize') => void
}

export function GanttRow({
  row,
  rowIndex,
  viewStart,
  viewEnd,
  innerWidth,
  headerHeight,
  resourcesLabel,
  conflictMessages,
  onSelectSubtask,
  onPointerBar,
}: Props) {
  const y = headerHeight + rowIndex * ROW_HEIGHT
  if (row.type === 'task') {
    return (
      <g>
        <rect x={0} y={y} width={innerWidth} height={ROW_HEIGHT} fill="#ffffff08" />
      </g>
    )
  }

  const start = new Date(row.subtask.start_date + 'T12:00:00')
  const end = new Date(row.subtask.end_date + 'T12:00:00')
  const x0 = timelineToX(startOfDayLocal(start), viewStart, viewEnd, innerWidth)
  const x1 = timelineToX(addCalendarDays(startOfDayLocal(end), 1), viewStart, viewEnd, innerWidth)
  const w = Math.max(6, x1 - x0)
  const color = row.subtask.color || row.task.color || '#ff3d3d'
  const rx = 6
  const barH = 28
  const barY = y + (ROW_HEIGHT - barH) / 2

  return (
    <g>
      <rect
        x={x0}
        y={barY}
        width={w}
        height={barH}
        rx={rx}
        fill={color}
        opacity={0.92}
        className="cursor-grab"
        onPointerDown={(e) => onPointerBar(e, row.subtask.id, 'move')}
        onClick={(e) => {
          e.stopPropagation()
          onSelectSubtask(row.subtask.id)
        }}
      />
      <text x={x0 + 8} y={barY + 18} fill="#1a1f2e" fontSize="12" fontWeight="600" pointerEvents="none">
        {row.subtask.name.length > 24 ? `${row.subtask.name.slice(0, 22)}…` : row.subtask.name}
      </text>
      {resourcesLabel ? (
        <text x={x0 + 8} y={barY + 30} fill="#1a1f2e" fontSize="9" opacity={0.85} pointerEvents="none">
          {resourcesLabel.length > 36 ? `${resourcesLabel.slice(0, 34)}…` : resourcesLabel}
        </text>
      ) : null}
      <ConflictWarningIcon x={x0 + w - 14} y={barY + 18} messages={conflictMessages} />
      <rect
        x={x0 + w - 6}
        y={barY}
        width={6}
        height={barH}
        fill="rgba(0,0,0,0.25)"
        className="cursor-ew-resize"
        onPointerDown={(e) => {
          e.stopPropagation()
          onPointerBar(e, row.subtask.id, 'resize')
        }}
      />
    </g>
  )
}
