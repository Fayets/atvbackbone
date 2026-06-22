import { useCallback, useEffect, useState } from 'react'
import { fetchMembers } from '../api/membersApi'
import { enrichMemberForDashboard } from '../utils/enrichMember'

export function useMembers() {
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await fetchMembers()
      setMembers((data ?? []).map(enrichMemberForDashboard))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar los integrantes')
      setMembers([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  return { members, loading, error, reload: load }
}
