import { useCallback, useEffect, useState } from 'react'
import { fetchFormTemplates, fetchSubmissionsByMonth } from '../api/formsApi'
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
      let submissions = []
      let questionsByMemberId = {}

      try {
        submissions = await fetchSubmissionsByMonth(period.month, period.year)
      } catch (err) {
        throw new Error(
          err instanceof Error ? err.message : 'No se pudieron cargar los envíos del mes',
        )
      }

      try {
        const templates = await fetchFormTemplates()
        questionsByMemberId = Object.fromEntries(
          templates.map((template) => [template.member_id, template.questions ?? []]),
        )
      } catch {
        /* Sin plantillas: igual mostramos semanas con envío en el dashboard */
      }

      setDashboardMembers(
        members.map((member) => {
          const questions = questionsByMemberId[member.id] ?? []
          const { weeks, weekSubmissions } = buildMemberWeekData(member.id, submissions)
          return {
            ...member,
            weeks,
            weekSubmissions,
            formQuestions: questions,
          }
        }),
      )
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'No se pudieron cargar los envíos del mes')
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
