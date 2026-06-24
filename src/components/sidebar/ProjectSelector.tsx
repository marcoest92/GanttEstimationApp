import type { Project } from '../../types'

type Props = {
  projects: Project[]
  value: string | null
  onChange: (id: string) => void
}

export function ProjectSelector({ projects, value, onChange }: Props) {
  return (
    <label className="mb-0 block text-xs font-medium uppercase tracking-wide text-[#e0e0e0]/80">
      Project
      <select
        className="mt-1 w-full rounded-md border border-white/10 bg-[#1a1f2e] px-2 py-2 text-sm text-white outline-none focus:border-[#ff3d3d]"
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
      >
        {projects.length === 0 ? <option value="">No projects</option> : null}
        {projects.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>
    </label>
  )
}
