import { useCallback, useEffect, useState } from 'react'
import MemberWeeklyForm from '../components/member/MemberWeeklyForm'
import AtvLogo from '../components/shared/AtvLogo'
import { fetchFormTemplateByMember, tryFetchSubmissionByWeek } from '../api/formsApi'
import { getCurrentFormPeriod } from '../utils/formPeriod'
import '../components/login/login.css'
import '../components/member/member-form.css'

export default function MemberPage({ member, onLogout }) {
  const period = getCurrentFormPeriod()
  const [template, setTemplate] = useState(null)
  const [existingSubmission, setExistingSubmission] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(null)

  const loadForm = useCallback(async () => {
    if (!member?.id) return
    setLoading(true)
    setLoadError(null)
    try {
      const [tpl, submission] = await Promise.all([
        fetchFormTemplateByMember(member.id),
        tryFetchSubmissionByWeek(
          member.id,
          period.week_number,
          period.month,
          period.year,
        ),
      ])
      setTemplate(tpl)
      setExistingSubmission(submission)
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'No se pudo cargar el formulario')
      setTemplate(null)
      setExistingSubmission(null)
    } finally {
      setLoading(false)
    }
  }, [member?.id, period.week_number, period.month, period.year])

  useEffect(() => {
    loadForm()
  }, [loadForm])

  if (!member) return null

  return (
    <div className="atv-page atv-page--form">
      <div className="atv-page__inner">
        <header className="atv-page__header">
          <AtvLogo className="atv-auth__logo" />
          <p className="atv-auth__eyebrow">Formulario semanal</p>
          <h1 className="atv-page__title">{member.name}</h1>
          <p className="atv-page__subtitle">{member.role}</p>
          <p className="atv-page__period">{period.label}</p>
        </header>

        <MemberWeeklyForm
          member={member}
          template={template}
          period={period}
          existingSubmission={existingSubmission}
          loading={loading}
          loadError={loadError}
          onRetry={loadForm}
          onLogout={onLogout}
          onSubmissionChanged={loadForm}
        />
      </div>
    </div>
  )
}
