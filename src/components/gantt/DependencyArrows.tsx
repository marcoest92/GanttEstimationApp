import { useMemo } from 'react'
import type { Row } from '../../types'
import { ROW_HEIGHT } from '../../types'

type Edge = { from: string; to: string }

type Props = {
  rows: Row[]
  edges: Edge[]
  barRects: Map<string, { x: number; y: number; w: number; h: number }>
  markerId: string
}

export function DependencyArrows({ rows, edges, barRects, markerId }: Props) {
  const paths = useMemo(() => {
    const headerHeight = 0
    const rowCenterY = (subtaskId: string) => {
      const idx = rows.findIndex((r) => r.type === 'subtask' && r.subtask.id === subtaskId)
      if (idx < 0) return null
      return headerHeight + idx * ROW_HEIGHT + ROW_HEIGHT / 2
    }
    const out: { d: string; key: string }[] = []
    for (const e of edges) {
      const a = barRects.get(e.from)
      const b = barRects.get(e.to)
      const y1 = rowCenterY(e.from)
      const y2 = rowCenterY(e.to)
      if (!a || !b || y1 == null || y2 == null) continue
      const x1 = a.x + a.w
      const x2 = b.x
      const midX = (x1 + x2) / 2
      const d = `M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2 - 4} ${y2}`
      out.push({ d, key: `${e.from}->${e.to}` })
    }
    return out
  }, [rows, edges, barRects])

  return (
    <g pointerEvents="none">
      {paths.map((p) => (
        <path
          key={p.key}
          d={p.d}
          stroke="var(--color-accent)"
          strokeWidth={2}
          fill="none"
          markerEnd={`url(#${markerId})`}
        />
      ))}
    </g>
  )
}
