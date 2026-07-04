import { useCallback, useEffect, useState } from 'react'
import { fetchSubmissionPdfsByMonth } from '../api/submissionPdfsApi'
import { buildMemberWeekData } from '../utils/buildMemberWeeks'

export function useDashboardMembers(members, period) {
  const [dashboardMembers, setDashboardMembers] = useState([])
  const [statusLoading, setStatusLoading] = useState(false)
  const [statusError, setStatusError] = useState(null)

  const loadStatus = useCallback(async () => {
    if (!members.length) {
      setDashboardMembers([])
      setStatusError(null)
      return
    }

    setStatusLoading(true)
    setStatusError(null)
    try {
      const pdfs = await fetchSubmissionPdfsByMonth(period.month, period.year)

      setDashboardMembers(
        members.map((member) => {
          const { weeks, weekPdfs } = buildMemberWeekData(member.id, pdfs)
          return {
            ...member,
            weeks,
            weekPdfs,
          }
        }),
      )
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'No se pudieron cargar los PDFs del mes')
      setDashboardMembers(
        members.map((member) => ({
          ...member,
          ...buildMemberWeekData(member.id, []),
        })),
      )
    } finally {
      setStatusLoading(false)
    }
  }, [members, period.month, period.year])

  useEffect(() => {
    loadStatus()
  }, [loadStatus])

  const displayMembers = dashboardMembers.length ? dashboardMembers : members

  return {
    members: displayMembers,
    statusLoading,
    statusError,
    reloadStatus: loadStatus,
  }
}
