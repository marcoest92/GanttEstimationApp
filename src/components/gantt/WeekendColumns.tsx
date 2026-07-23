import { eachCalendarDay } from '../../lib/dates'
import { timelineToX } from '../../lib/ganttLayout'

type Props = {
  viewStart: Date
  viewEnd: Date
  innerWidth: number
  headerHeight: number
  bodyHeight: number
}

export function WeekendColumns({ viewStart, viewEnd, innerWidth, headerHeight, bodyHeight }: Props) {
  const days = eachCalendarDay(viewStart, viewEnd)
  return (
    <g>
      {days.map((d) => {
        const day = d.getDay()
        if (day !== 0 && day !== 6) return null
        const x = timelineToX(d, viewStart, viewEnd, innerWidth)
        const x2 = timelineToX(new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1), viewStart, viewEnd, innerWidth)
        const w = Math.max(1, x2 - x)
        return (
          <rect
            key={d.toISOString()}
            x={x}
            y={headerHeight}
            width={w}
            height={bodyHeight}
            fill="var(--color-veil)"
          />
        )
      })}
    </g>
  )
}
