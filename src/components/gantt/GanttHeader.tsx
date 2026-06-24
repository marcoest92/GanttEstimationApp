import type { TimelineScale } from '../../types'
import { GANTT_HEADER_HEIGHT } from '../../lib/ganttLayout'
import { columnWidthForHeader, headerColumns } from '../../lib/ganttLayout'

type Props = {
  scale: TimelineScale
  viewStart: Date
  viewEnd: Date
  innerWidth: number
}

export function GanttHeader({ scale, viewStart, viewEnd, innerWidth }: Props) {
  const cols = headerColumns(scale, viewStart, viewEnd)
  return (
    <div
      className="flex shrink-0 border-b border-white/10 bg-[#1a1f2e] text-[11px] text-[#e0e0e0]"
      style={{ height: GANTT_HEADER_HEIGHT, width: innerWidth }}
    >
      {cols.map((c, i) => {
        const next = cols[i + 1]?.start ?? null
        const w = columnWidthForHeader(c.start, next, innerWidth, viewStart, viewEnd)
        return (
          <div
            key={c.start.toISOString()}
            className="flex items-center justify-center border-r border-white/10"
            style={{ width: w, minWidth: w }}
          >
            {c.label}
          </div>
        )
      })}
    </div>
  )
}
