import { useEffect, useState } from 'react'
import Sidebar from '../components/admin/Sidebar'
import Topbar from '../components/admin/Topbar'
import MemberCard from '../components/admin/MemberCard'
import ClaudeModal from '../components/admin/ClaudeModal'
import DailyModal from '../components/admin/DailyModal'
import WeekSubmissionModal from '../components/admin/WeekSubmissionModal'
import ConclusionsHistoryModal from '../components/admin/ConclusionsHistoryModal'
import ConclusionsPage from './ConclusionsPage'
import AddMemberModal from '../components/admin/AddMemberModal'
import EditMemberModal from '../components/admin/EditMemberModal'
import FormsPage from './FormsPage'
import DocsPage from './DocsPage'
import SettingsPage from './SettingsPage'
import { useMembersContext } from '../context/MembersContext'
import { useDashboardMembers } from '../hooks/useDashboardMembers'
import { getCurrentFormPeriod } from '../utils/formPeriod'
import { DataError, DataLoading } from '../components/shared/DataState'
import '../components/admin/admin.css'

function getInitialTheme() {
  const saved = localStorage.getItem('atv-admin-theme')
  if (saved === 'light' || saved === 'dark') return saved
  return 'light'
}

export default function AdminPage({ onLogout }) {
  const { members, loading, error, reload } = useMembersContext()
  const period = getCurrentFormPeriod()
  const {
    members: dashboardMembers,
    statusLoading,
    statusError,
    reloadStatus,
  } = useDashboardMembers(members, period)
  const [activeNav, setActiveNav] = useState('dashboard')
  const [formsKey, setFormsKey] = useState(0)
  const [docsKey, setDocsKey] = useState(0)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [claudeMember, setClaudeMember] = useState(null)
  const [dailyMember, setDailyMember] = useState(null)
  const [conclusionsHistoryOpen, setConclusionsHistoryOpen] = useState(false)
  const [conclusionsState, setConclusionsState] = useState(null)
  const [addMemberOpen, setAddMemberOpen] = useState(false)
  const [editMember, setEditMember] = useState(null)
  const [weekView, setWeekView] = useState(null)
  const [theme, setTheme] = useState(getInitialTheme)

  function handleWeekClick(member, weekNumber) {
    const submission = member.weekSubmissions?.[weekNumber - 1]
    if (!submission) return
    setWeekView({ member, weekNumber, submission })
  }

  useEffect(() => {
    localStorage.setItem('atv-admin-theme', theme)
  }, [theme])

  useEffect(() => {
    if (activeNav === 'dashboard' && members.length) {
      reloadStatus()
    }
  }, [activeNav, members.length, reloadStatus])

  function closeSidebar() {
    setSidebarOpen(false)
  }

  function toggleTheme() {
    setTheme((current) => (current === 'dark' ? 'light' : 'dark'))
  }

  function handleNavigate(nav) {
    setActiveNav(nav)
    if (nav === 'forms') setFormsKey((key) => key + 1)
    if (nav === 'docs') setDocsKey((key) => key + 1)
  }

  return (
    <div
      className={`admin${theme === 'dark' || activeNav === 'conclusions' ? ' admin--dark' : ''}`}
    >
      {sidebarOpen ? (
        <button
          type="button"
          className="admin__overlay"
          aria-label="Cerrar menú"
          onClick={closeSidebar}
        />
      ) : null}

      <Sidebar
        open={sidebarOpen}
        activeNav={activeNav}
        onNavigate={handleNavigate}
        onLogout={onLogout}
        onClose={closeSidebar}
        onConclusionsHistory={() => setConclusionsHistoryOpen(true)}
        onOpenSettings={() => setActiveNav('settings')}
      />

      <div className="admin__main">
        {activeNav === 'dashboard' ? (
          <>
            <Topbar
              onMenuClick={() => setSidebarOpen(true)}
              onConclusions={() => {
                setConclusionsState({ step: 'setup' })
                setActiveNav('conclusions')
              }}
              onAddMember={() => setAddMemberOpen(true)}
              showAddMember
              theme={theme}
              onToggleTheme={toggleTheme}
              sectionTitle="Dashboard"
            />
            <main className="admin__content">
              {loading || statusLoading ? (
                <DataLoading message="Cargando equipo…" />
              ) : null}
              {error ? <DataError message={error} onRetry={reload} /> : null}
              {!error && statusError ? (
                <DataError
                  message={statusError}
                  onRetry={() => {
                    reload()
                    reloadStatus()
                  }}
                />
              ) : null}
              {!loading && !statusLoading && !error ? (
                <div className="admin__grid">
                  {dashboardMembers.map((member) => (
                    <MemberCard
                      key={member.id}
                      member={member}
                      onClaude={() => setClaudeMember(member)}
                      onDaily={() => setDailyMember(member)}
                      onEdit={() => setEditMember(member)}
                      onWeekClick={handleWeekClick}
                    />
                  ))}
                </div>
              ) : null}
            </main>
            <ClaudeModal member={claudeMember} onClose={() => setClaudeMember(null)} />
            <DailyModal member={dailyMember} onClose={() => setDailyMember(null)} />
            <WeekSubmissionModal
              member={weekView?.member}
              weekNumber={weekView?.weekNumber}
              month={period.month}
              year={period.year}
              submission={weekView?.submission}
              questions={weekView?.member?.formQuestions}
              theme={theme}
              onClose={() => setWeekView(null)}
              onDeleted={reloadStatus}
            />
          </>
        ) : null}

        {activeNav === 'conclusions' ? (
          <ConclusionsPage
            key={`${conclusionsState?.step ?? 'setup'}-${conclusionsState?.reportId ?? ''}`}
            onMenuClick={() => setSidebarOpen(true)}
            theme={theme}
            onToggleTheme={toggleTheme}
            initialStep={conclusionsState?.step ?? 'setup'}
            viewReportId={conclusionsState?.reportId ?? null}
            onBack={() => {
              setConclusionsState(null)
              setActiveNav('dashboard')
            }}
          />
        ) : null}

        {activeNav === 'forms' ? (
          <FormsPage
            key={formsKey}
            onMenuClick={() => setSidebarOpen(true)}
            theme={theme}
            onToggleTheme={toggleTheme}
          />
        ) : null}

        {activeNav === 'docs' ? (
          <DocsPage
            key={docsKey}
            onMenuClick={() => setSidebarOpen(true)}
            theme={theme}
            onToggleTheme={toggleTheme}
          />
        ) : null}

        {activeNav === 'settings' ? (
          <SettingsPage
            onMenuClick={() => setSidebarOpen(true)}
            theme={theme}
            onToggleTheme={toggleTheme}
          />
        ) : null}
      </div>

      <ConclusionsHistoryModal
        open={conclusionsHistoryOpen}
        onClose={() => setConclusionsHistoryOpen(false)}
        onOpenReport={(reportId) => {
          setConclusionsState({ step: 'view', reportId })
          setActiveNav('conclusions')
        }}
      />
      <AddMemberModal
        open={addMemberOpen}
        onClose={() => setAddMemberOpen(false)}
        onCreated={reload}
      />
      <EditMemberModal
        open={Boolean(editMember)}
        member={editMember}
        onClose={() => setEditMember(null)}
        onUpdated={reload}
        onDeleted={reload}
      />
    </div>
  )
}
