import { countWorkingDays } from '../../lib/workingDays'
import { parseDateOnly } from '../../lib/dates'
import type { Resource, Subtask, Task } from '../../types'
import { ROW_HEIGHT } from '../../types'

type Props = {
  subtask: Subtask
  task: Task
  resources: Resource[]
  onClick: () => void
}

export function SubtaskRow({ subtask, task: _task, resources, onClick }: Props) {
  const names = subtask.resource_ids
    .map((id) => resources.find((r) => r.id === id)?.name)
    .filter(Boolean)
    .join(', ')
  const wd = countWorkingDays(parseDateOnly(subtask.start_date), parseDateOnly(subtask.end_date))

  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full flex-col items-start justify-center border-b border-white/5 px-3 text-left hover:bg-white/5"
      style={{ height: ROW_HEIGHT }}
    >
      <span className="text-sm text-white">{subtask.name}</span>
      <span className="text-[10px] leading-tight text-[#e0e0e0]/70">{names || 'Unassigned'}</span>
      <span className="sr-only">{wd} working days</span>
    </button>
  )
}
