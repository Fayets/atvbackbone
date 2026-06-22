import { useCallback, useEffect, useState } from 'react'
import FormsGrid from '../components/forms/FormsGrid'
import FormTemplate from '../components/forms/FormTemplate'
import Topbar from '../components/admin/Topbar'
import { useMembersContext } from '../context/MembersContext'
import { DataError, DataLoading } from '../components/shared/DataState'
import { fetchFormTemplateByMember, fetchSubmissionsByMonth } from '../api/formsApi'
import { getCurrentFormPeriod } from '../utils/formPeriod'
import '../components/forms/forms.css'

export default function FormsPage({
  onMenuClick,
  theme,
  onToggleTheme,
}) {
  const { members, loading, error, reload } = useMembersContext()
  const period = getCurrentFormPeriod()
  const [submittedMemberIds, setSubmittedMemberIds] = useState(() => new Set())
  const [submissionsLoading, setSubmissionsLoading] = useState(false)
  const [view, setView] = useState('list')
  const [selectedMember, setSelectedMember] = useState(null)
  const [templateLoading, setTemplateLoading] = useState(false)
  const [templateError, setTemplateError] = useState(null)

  const loadSubmissions = useCallback(async () => {
    setSubmissionsLoading(true)
    try {
      const submissions = await fetchSubmissionsByMonth(period.month, period.year)
      const ids = new Set(
        submissions
          .filter((s) => s.week_number === period.week_number)
          .map((s) => s.member_id),
      )
      setSubmittedMemberIds(ids)
    } catch {
      setSubmittedMemberIds(new Set())
    } finally {
      setSubmissionsLoading(false)
    }
  }, [period.month, period.year, period.week_number])

  useEffect(() => {
    if (!loading && members.length) loadSubmissions()
  }, [loading, members.length, loadSubmissions])

  async function handleSelect(member) {
    setView('template')
    setTemplateLoading(true)
    setTemplateError(null)
    setSelectedMember({
      id: member.id,
      name: member.name,
      role: member.role,
      questions: [],
    })

    try {
      const template = await fetchFormTemplateByMember(member.id)
      setSelectedMember({
        id: member.id,
        name: member.name,
        role: member.role,
        templateId: template.id,
        title: template.title,
        description: template.description,
        questions: template.questions ?? [],
      })
    } catch (err) {
      setTemplateError(
        err instanceof Error ? err.message : 'No se pudo cargar el formulario',
      )
    } finally {
      setTemplateLoading(false)
    }
  }

  function handleBack() {
    setView('list')
    setSelectedMember(null)
    setTemplateError(null)
  }

  if (view === 'template') {
    return (
      <FormTemplate
        member={selectedMember}
        questions={selectedMember?.questions}
        loading={templateLoading}
        error={templateError}
        onBack={handleBack}
        onRetry={() => selectedMember && handleSelect(selectedMember)}
        onSaved={(template) => {
          setSelectedMember((prev) =>
            prev
              ? {
                  ...prev,
                  description: template.description,
                  questions: template.questions ?? [],
                }
              : prev,
          )
        }}
      />
    )
  }

  return (
    <>
      <Topbar
        onMenuClick={onMenuClick}
        theme={theme}
        onToggleTheme={onToggleTheme}
        sectionTitle="Formularios"
        showConclusions={false}
        showCreateForm
      />
      <main className="admin__content admin__content--flush">
        {loading ? <DataLoading message="Cargando formularios…" /> : null}
        {error ? <DataError message={error} onRetry={reload} /> : null}
        {!loading && !error ? (
          <FormsGrid
            members={members}
            submittedMemberIds={submittedMemberIds}
            onSelect={handleSelect}
          />
        ) : null}
        {submissionsLoading ? (
          <p className="forms-page__status-hint">Actualizando estado de envíos…</p>
        ) : null}
      </main>
    </>
  )
}
