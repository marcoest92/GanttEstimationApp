export type ProjectRole = 'editor' | 'viewer'

export type Profile = {
  id: string
  email: string
  full_name: string | null
}

export type ProjectMember = {
  id: string
  project_id: string
  user_id: string
  role: ProjectRole
  created_at: string
  profile: Profile
}

export type Project = {
  id: string
  name: string
  description: string | null
  start_date: string | null
  end_date: string | null
  owner_id: string
  created_at: string
}

export type Task = {
  id: string
  project_id: string
  name: string
  color: string
  order_index: number
  collapsed: boolean
  created_at: string
  subtasks: Subtask[]
}

export type Subtask = {
  id: string
  task_id: string
  name: string
  start_date: string
  end_date: string
  progress: number
  order_index: number
  color: string | null
  created_at: string
  resource_ids: string[]
  depends_on: string[]
}

export type Resource = {
  id: string
  project_id: string
  name: string
}

export type Row =
  | { type: 'task'; task: Task }
  | { type: 'subtask'; subtask: Subtask; task: Task }
  | { type: 'add_subtask'; task: Task }
  | { type: 'resources_section' }
  | { type: 'resource_row'; resource: Resource }
  | { type: 'resource_input' }
  | { type: 'add_task' }

export type TimelineScale = 'day' | 'week' | 'month'

export const ROW_HEIGHT = 48

export const COLOR_SWATCHES = [
  { label: 'Red', value: '#ff3d3d' },
  { label: 'Blue', value: '#3b82f6' },
  { label: 'Yellow', value: '#eab308' },
  { label: 'Green', value: '#22c55e' },
  { label: 'Purple', value: '#a855f7' },
] as const
