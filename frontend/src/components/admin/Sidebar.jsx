import AtvLogo from '../shared/AtvLogo'
import './admin.css'

function IconDashboard() {
  return (
    <svg width="16" height="16" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <rect x="1" y="1" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.2" />
      <rect x="8" y="1" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.2" />
      <rect x="1" y="8" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.2" />
      <rect x="8" y="8" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  )
}

function IconForms() {
  return (
    <svg width="16" height="16" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path
        d="M4 2h6l2 2v8a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1z"
        stroke="currentColor"
        strokeWidth="1.2"
      />
      <path d="M8 2v3h3M5 7h4M5 9.5h4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  )
}

function IconDocs() {
  return (
    <svg width="16" height="16" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path
        d="M4 1.5h5l3 3V12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V2.5a1 1 0 0 1 1-1z"
        stroke="currentColor"
        strokeWidth="1.2"
      />
      <path d="M9 1.5V4.5h3" stroke="currentColor" strokeWidth="1.2" />
      <path d="M5 7h4M5 9.5h4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  )
}

function IconSettings() {
  return (
    <svg width="16" height="16" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <circle cx="7" cy="7" r="2" stroke="currentColor" strokeWidth="1.2" />
      <path
        d="M7 1.5v1.2M7 11.3v1.2M1.5 7h1.2M11.3 7h1.2M3.1 3.1l.85.85M10.05 10.05l.85.85M3.1 10.9l.85-.85M10.05 3.95l.85-.85"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  )
}

function IconHistory() {
  return (
    <svg width="16" height="16" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.2" />
      <path
        d="M7 4v3.2l2 1.2"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export default function Sidebar({
  open,
  activeNav,
  onNavigate,
  onLogout,
  onClose,
  onConclusionsHistory,
  onOpenSettings,
}) {
  function handleNav(id) {
    onNavigate?.(id)
    onClose?.()
  }

  function handleSettings() {
    onOpenSettings?.()
    onClose?.()
  }

  return (
    <aside className={`admin-sidebar${open ? ' admin-sidebar--open' : ''}`}>
      <div className="admin-sidebar__header">
        <AtvLogo className="admin-sidebar__logo" />
        <p className="admin-sidebar__brand">ATV Backbone</p>
      </div>
      <nav className="admin-sidebar__nav" aria-label="Principal">
        <button
          type="button"
          className={`admin-sidebar__link${activeNav === 'dashboard' ? ' admin-sidebar__link--active' : ''}`}
          onClick={() => handleNav('dashboard')}
        >
          <IconDashboard />
          Dashboard
        </button>
        <button
          type="button"
          className={`admin-sidebar__link${activeNav === 'forms' ? ' admin-sidebar__link--active' : ''}`}
          onClick={() => handleNav('forms')}
        >
          <IconForms />
          Formularios
        </button>
        <button
          type="button"
          className={`admin-sidebar__link${activeNav === 'docs' ? ' admin-sidebar__link--active' : ''}`}
          onClick={() => handleNav('docs')}
        >
          <IconDocs />
          Documentación
        </button>
        <button
          type="button"
          className="admin-sidebar__link admin-sidebar__link--secondary"
          onClick={() => {
            onConclusionsHistory?.()
            onClose?.()
          }}
        >
          <IconHistory />
          Historial de conclusiones
        </button>
      </nav>
      <footer className="admin-sidebar__footer">
        <span className="admin-sidebar__user">Juan</span>
        <div className="admin-sidebar__footer-actions">
          <button
            type="button"
            className={`admin-sidebar__icon-btn${
              activeNav === 'settings' ? ' admin-sidebar__icon-btn--active' : ''
            }`}
            onClick={handleSettings}
            aria-label="Configuración"
            title="Configuración"
          >
            <IconSettings />
          </button>
          <button
            type="button"
            className="admin-sidebar__logout"
            onClick={() => {
              onClose?.()
              onLogout()
            }}
          >
            Salir
          </button>
        </div>
      </footer>
    </aside>
  )
}
