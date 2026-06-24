import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { formatDateOnly, parseDateOnly } from '../../lib/dates'
import { addWorkingDays, countWorkingDays, startOfDay, workingDaysFromUnits } from '../../lib/workingDays'
import { COLOR_SWATCHES, type Resource, type Subtask, type Task } from '../../types'

type Props = {
  task: Task
  subtask: Subtask
  resources: Resource[]
  onClose: () => void
  onSaveSubtask: (patch: Partial<Subtask> & { id: string }) => Promise<void> | void
  onTaskColor: (taskId: string, color: string) => Promise<void> | void
  onDelete: (id: string) => Promise<void> | void
  onAddResource: (name: string) => Promise<Resource | null>
  onAddResourceToSubtask: (
    subtaskId: string,
    resourceId: string,
  ) => Promise<{ ok: true } | { ok: false; message: string }>
  onRemoveResourceFromSubtask: (subtaskId: string, resourceId: string) => Promise<void>
}

function computeEndFromDuration(
  startDateStr: string,
  durationValue: number,
  unit: 'day' | 'week' | 'month',
): string {
  const s = startOfDay(parseDateOnly(startDateStr))
  const workingDays = workingDaysFromUnits(durationValue, unit)
  const endDate = workingDays <= 1 ? s : addWorkingDays(s, workingDays - 1)
  return formatDateOnly(endDate)
}

export function EditSubtaskPanel({
  task,
  subtask,
  resources,
  onClose,
  onSaveSubtask,
  onTaskColor,
  onDelete,
  onAddResource,
  onAddResourceToSubtask,
  onRemoveResourceFromSubtask,
}: Props) {
  const [name, setName] = useState(subtask.name)
  const [start, setStart] = useState(subtask.start_date)
  const [end, setEnd] = useState(subtask.end_date)
  const [durValue, setDurValue] = useState(1)
  const [durUnit, setDurUnit] = useState<'day' | 'week' | 'month'>('day')
  const [progress, setProgress] = useState(subtask.progress)
  const [dependsOn, setDependsOn] = useState<string[]>([...subtask.depends_on])
  const [newResourceName, setNewResourceName] = useState('')
  const [assignError, setAssignError] = useState<string | null>(null)

  const durationFieldsFocusedRef = useRef(false)
  const prevDurRef = useRef<{ v: number; u: 'day' | 'week' | 'month' } | null>(null)
  const endRef = useRef(end)
  endRef.current = end
  const nameRef = useRef(name)
  nameRef.current = name
  const progressRef = useRef(progress)
  progressRef.current = progress
  const dependsOnRef = useRef(dependsOn)
  dependsOnRef.current = dependsOn

  useEffect(() => {
    setName(subtask.name)
    setStart(subtask.start_date)
    setEnd(subtask.end_date)
    const wd = countWorkingDays(parseDateOnly(subtask.start_date), parseDateOnly(subtask.end_date))
    setDurValue(Math.max(1, wd))
    setDurUnit('day')
    setProgress(subtask.progress)
    setDependsOn([...subtask.depends_on])
    setAssignError(null)
    prevDurRef.current = null
  }, [subtask])

  const workingDaysHint = useMemo(() => {
    if (!start || !end) return ''
    const n = countWorkingDays(parseDateOnly(start), parseDateOnly(end))
    return `= ${n} working days`
  }, [start, end])

  const peerSubtasks = useMemo(
    () => task.subtasks.filter((s) => s.id !== subtask.id),
    [task.subtasks, subtask.id],
  )

  const persist = useCallback(
    async (overrides?: Partial<Pick<Subtask, 'start_date' | 'end_date' | 'name' | 'progress' | 'depends_on'>>) => {
      await onSaveSubtask({
        id: subtask.id,
        name: overrides?.name ?? name,
        start_date: overrides?.start_date ?? start,
        end_date: overrides?.end_date ?? end,
        progress: overrides?.progress ?? progress,
        depends_on: overrides?.depends_on ?? dependsOn,
      })
    },
    [subtask.id, name, start, end, progress, dependsOn, onSaveSubtask],
  )

  /** Keep start fixed; derive end from duration (Days = N wd, Weeks = N×5, Months = N×22). */
  useEffect(() => {
    const safeDur = Math.max(1, Math.floor(Number.isFinite(Number(durValue)) ? Number(durValue) : 1) || 1)
    if (safeDur !== durValue) {
      setDurValue(safeDur)
      return
    }

    const newEnd = computeEndFromDuration(start, safeDur, durUnit)
    const workingDays = workingDaysFromUnits(safeDur, durUnit)

    const wasInitialized = prevDurRef.current !== null
    const durationChanged =
      wasInitialized && (prevDurRef.current!.v !== safeDur || prevDurRef.current!.u !== durUnit)

    if (durationChanged) {
      console.log('[duration->end]', {
        start_date: start,
        durationValue: safeDur,
        unit: durUnit,
        workingDays,
        calculatedEnd: newEnd,
      })
    }

    if (newEnd === endRef.current) {
      prevDurRef.current = { v: safeDur, u: durUnit }
      return
    }

    setEnd(newEnd)
    endRef.current = newEnd
    void onSaveSubtask({
      id: subtask.id,
      name: nameRef.current,
      start_date: start,
      end_date: newEnd,
      progress: progressRef.current,
      depends_on: dependsOnRef.current,
    })

    prevDurRef.current = { v: safeDur, u: durUnit }
  }, [start, durValue, durUnit, subtask.id, onSaveSubtask])

  const handleClose = useCallback(() => {
    void (async () => {
      await persist()
      onClose()
    })()
  }, [persist, onClose])

  const toggleDep = (id: string) => {
    setDependsOn((d) => (d.includes(id) ? d.filter((x) => x !== id) : [...d, id]))
  }

  return (
    <aside className="fixed inset-y-0 right-0 z-40 flex w-full max-w-md flex-col border-l border-white/10 bg-[#222840] shadow-2xl">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <h2 className="font-heading text-2xl uppercase tracking-wide text-white">Edit subtask</h2>
        <button type="button" className="text-[#e0e0e0] hover:text-white" onClick={handleClose} aria-label="Close">
          ✕
        </button>
      </div>
      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4 text-sm">
        <label className="block text-[#e0e0e0]">
          Name
          <input
            className="mt-1 w-full rounded-md border border-white/10 bg-[#1a1f2e] px-2 py-2 text-white outline-none focus:border-[#ff3d3d]"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => void persist()}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                void persist()
              }
            }}
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-[#e0e0e0]">
            Start
            <input
              type="date"
              className="mt-1 w-full rounded-md border border-white/10 bg-[#1a1f2e] px-2 py-2 text-white"
              value={start}
              onChange={(e) => {
                setStart(e.target.value)
              }}
              onBlur={() => void persist()}
            />
          </label>
          <label className="block text-[#e0e0e0]">
            End
            <input
              type="date"
              className="mt-1 w-full rounded-md border border-white/10 bg-[#1a1f2e] px-2 py-2 text-white"
              value={end}
              onChange={(e) => {
                const v = e.target.value
                setEnd(v)
                if (!durationFieldsFocusedRef.current) {
                  const wd = countWorkingDays(parseDateOnly(start), parseDateOnly(v))
                  setDurValue(Math.max(1, wd))
                  setDurUnit('day')
                }
                void persist({ end_date: v })
              }}
              onBlur={() => void persist()}
            />
            {workingDaysHint ? (
              <p className="mt-1 text-xs text-[#e0e0e0]/80">{workingDaysHint}</p>
            ) : null}
          </label>
        </div>

        <div className="flex flex-wrap items-end gap-2">
          <label className="text-[#e0e0e0]">
            Duration
            <div className="mt-1 flex gap-2">
              <input
                type="number"
                min={1}
                className="w-24 rounded-md border border-white/10 bg-[#1a1f2e] px-2 py-2 text-white"
                value={durValue}
                onChange={(e) => {
                  const raw = Number(e.target.value)
                  const n = Number.isFinite(raw) && raw >= 1 ? Math.floor(raw) : 1
                  setDurValue(n)
                }}
                onFocus={() => {
                  durationFieldsFocusedRef.current = true
                }}
                onBlur={() => {
                  durationFieldsFocusedRef.current = false
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    void persist()
                  }
                }}
              />
              <select
                className="rounded-md border border-white/10 bg-[#1a1f2e] px-2 py-2 text-white"
                value={durUnit}
                onChange={(e) => setDurUnit(e.target.value as 'day' | 'week' | 'month')}
                onFocus={() => {
                  durationFieldsFocusedRef.current = true
                }}
                onBlur={() => {
                  durationFieldsFocusedRef.current = false
                }}
              >
                <option value="day">Days</option>
                <option value="week">Weeks</option>
                <option value="month">Months</option>
              </select>
            </div>
          </label>
        </div>

        <label className="block text-[#e0e0e0]">
          Progress ({progress}%)
          <input
            type="range"
            min={0}
            max={100}
            className="mt-2 w-full accent-[#ff3d3d]"
            value={progress}
            onChange={(e) => setProgress(Number(e.target.value))}
            onMouseUp={() => void persist()}
            onTouchEnd={() => void persist()}
          />
        </label>

        <div>
          <div className="mb-2 text-[#e0e0e0]">Task color</div>
          <div className="flex gap-2">
            {COLOR_SWATCHES.map((c) => (
              <button
                key={c.value}
                type="button"
                title={c.label}
                className={`h-8 w-8 rounded-full border-2 ${
                  (task.color || '#ff3d3d').toLowerCase() === c.value.toLowerCase()
                    ? 'border-white'
                    : 'border-transparent hover:border-white/40'
                }`}
                style={{ backgroundColor: c.value }}
                onClick={() => void onTaskColor(task.id, c.value)}
              />
            ))}
          </div>
        </div>

        <div>
          <div className="mb-2 text-[#e0e0e0]">Depends on</div>
          <div className="max-h-40 space-y-2 overflow-y-auto rounded-md border border-white/10 bg-[#1a1f2e] p-2">
            {peerSubtasks.length === 0 ? (
              <p className="text-xs text-[#e0e0e0]/60">No other subtasks in this task.</p>
            ) : (
              peerSubtasks.map((s) => (
                <label key={s.id} className="flex items-center gap-2 text-[#e0e0e0]">
                  <input
                    type="checkbox"
                    checked={dependsOn.includes(s.id)}
                    onChange={() => toggleDep(s.id)}
                    onBlur={() => void persist()}
                  />
                  <span className="truncate">{s.name}</span>
                </label>
              ))
            )}
          </div>
        </div>

        <div>
          <div className="mb-2 text-[#e0e0e0]">Assigned to</div>
          <div className="mb-2 flex flex-wrap gap-2">
            {subtask.resource_ids.map((rid) => {
              const r = resources.find((x) => x.id === rid)
              return (
                <span
                  key={rid}
                  className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-1 text-xs text-white"
                >
                  {r?.name ?? rid}
                  <button
                    type="button"
                    className="text-[#ff3d3d]"
                    onClick={() => void onRemoveResourceFromSubtask(subtask.id, rid)}
                  >
                    ×
                  </button>
                </span>
              )
            })}
          </div>
          <select
            className="mb-2 w-full rounded-md border border-white/10 bg-[#1a1f2e] px-2 py-2 text-white"
            defaultValue=""
            onChange={async (e) => {
              const id = e.target.value
              e.target.value = ''
              if (!id) return
              setAssignError(null)
              const res = await onAddResourceToSubtask(subtask.id, id)
              if (!res.ok) setAssignError(res.message)
            }}
          >
            <option value="">Add existing resource…</option>
            {resources
              .filter((r) => !subtask.resource_ids.includes(r.id))
              .map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
          </select>
          {assignError ? <p className="mb-2 text-xs text-red-400">{assignError}</p> : null}
          <div className="flex gap-2">
            <input
              placeholder="New resource name"
              className="min-w-0 flex-1 rounded-md border border-white/10 bg-[#1a1f2e] px-2 py-2 text-white"
              value={newResourceName}
              onChange={(e) => setNewResourceName(e.target.value)}
            />
            <button
              type="button"
              className="shrink-0 rounded-md border border-white/20 px-3 py-2 text-[#e0e0e0] hover:bg-white/10"
              onClick={async () => {
                const n = newResourceName.trim()
                if (!n) return
                const created = await onAddResource(n)
                setNewResourceName('')
                if (created) {
                  const res = await onAddResourceToSubtask(subtask.id, created.id)
                  if (!res.ok) setAssignError(res.message)
                }
              }}
            >
              + New resource
            </button>
          </div>
        </div>
      </div>
      <div className="border-t border-white/10 p-4">
        <button
          type="button"
          className="w-full rounded-md bg-red-900/80 py-2 text-sm font-semibold text-red-100 hover:bg-red-800"
          onClick={() => void onDelete(subtask.id)}
        >
          Delete subtask
        </button>
      </div>
    </aside>
  )
}
