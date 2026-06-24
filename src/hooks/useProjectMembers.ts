import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { ProjectMember, ProjectRole } from '../types'

type MemberRow = {
  id: string
  project_id: string
  user_id: string
  role: ProjectRole
  created_at: string
  profiles: { id: string; email: string; full_name: string | null } | { id: string; email: string; full_name: string | null }[] | null
}

function mapMember(row: MemberRow): ProjectMember | null {
  const raw = row.profiles
  const profile = Array.isArray(raw) ? raw[0] : raw
  if (!profile) return null
  return {
    id: row.id,
    project_id: row.project_id,
    user_id: row.user_id,
    role: row.role,
    created_at: row.created_at,
    profile: {
      id: profile.id,
      email: profile.email,
      full_name: profile.full_name,
    },
  }
}

export function useProjectMembers(projectId: string | null, enabled: boolean) {
  const [members, setMembers] = useState<ProjectMember[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const refreshMembers = useCallback(async () => {
    if (!supabase || !projectId || !enabled) {
      setMembers([])
      return
    }
    setLoading(true)
    setError(null)
    const { data, error: e } = await supabase
      .from('project_members')
      .select('id, project_id, user_id, role, created_at, profiles ( id, email, full_name )')
      .eq('project_id', projectId)
      .order('created_at', { ascending: true })

    setLoading(false)
    if (e) {
      setError(e.message)
      return
    }
    const mapped = (data as MemberRow[] | null)?.map(mapMember).filter((m): m is ProjectMember => m !== null) ?? []
    setMembers(mapped)
  }, [projectId, enabled])

  useEffect(() => {
    void refreshMembers()
  }, [refreshMembers])

  const inviteMember = useCallback(
    async (email: string, role: ProjectRole): Promise<{ ok: true } | { ok: false; notRegistered: boolean; message: string }> => {
      if (!supabase || !projectId) {
        return { ok: false, notRegistered: false, message: 'No active project' }
      }
      const trimmed = email.trim()
      if (!trimmed) {
        return { ok: false, notRegistered: false, message: 'Enter an email address' }
      }

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('id')
        .eq('email', trimmed)
        .maybeSingle()

      if (profileError) {
        return { ok: false, notRegistered: false, message: profileError.message }
      }
      if (!profile) {
        return { ok: false, notRegistered: true, message: 'Este usuario debe registrarse primero' }
      }

      const { data: existing } = await supabase
        .from('project_members')
        .select('id')
        .eq('project_id', projectId)
        .eq('user_id', profile.id)
        .maybeSingle()

      if (existing) {
        return { ok: false, notRegistered: false, message: 'This user is already a member' }
      }

      const { error: insertError } = await supabase.from('project_members').insert({
        project_id: projectId,
        user_id: profile.id,
        role,
      })

      if (insertError) {
        return { ok: false, notRegistered: false, message: insertError.message }
      }

      await refreshMembers()
      return { ok: true }
    },
    [projectId, refreshMembers],
  )

  return { members, loading, error, refreshMembers, inviteMember }
}
