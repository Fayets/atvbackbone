import './admin.css'

function IconSun() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <circle cx="9" cy="9" r="3.5" stroke="currentColor" strokeWidth="1.2" />
      <path
        d="M9 1.5V3M9 15v1.5M1.5 9H3M15 9h1.5M3.4 3.4l1.06 1.06M13.54 13.54l1.06 1.06M3.4 14.6l1.06-1.06M13.54 4.46l1.06-1.06"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  )
}

function IconMoon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <path
        d="M7.5 2.2a6.3 6.3 0 1 0 8.3 8.3A6.3 6.3 0 0 1 7.5 2.2Z"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export default function Topbar({
  onMenuClick,
  onConclusions,
  onAddMember,
  theme,
  onToggleTheme,
  sectionTitle = 'Dashboard',
  showConclusions = true,
  showAddMember = false,
  showCreateForm = false,
  showUploadDoc = false,
  onUploadDoc,
}) {
  const isDark = theme === 'dark'

  return (
    <header className="admin-topbar">
      <div className="admin-topbar__left">
        <button
          type="button"
          className="admin-topbar__menu"
          onClick={onMenuClick}
          aria-label="Abrir menú"
        >
          <span />
          <span />
          <span />
        </button>
        <p className="admin-topbar__breadcrumb">
          Backbone · <strong>{sectionTitle}</strong>
        </p>
      </div>
      <div className="admin-topbar__actions">
        <button
          type="button"
          className="admin-topbar__theme"
          onClick={onToggleTheme}
          aria-label={isDark ? 'Activar modo claro' : 'Activar modo oscuro'}
          title={isDark ? 'Modo claro' : 'Modo oscuro'}
        >
          {isDark ? <IconSun /> : <IconMoon />}
        </button>
        {showCreateForm ? (
          <button type="button" className="admin-btn admin-btn--ghost forms-topbar__create">
            + Crear formulario
          </button>
        ) : null}
        {showUploadDoc ? (
          <button type="button" className="admin-btn admin-btn--primary" onClick={onUploadDoc}>
            + Subir documento
          </button>
        ) : null}
        {showConclusions ? (
          <button type="button" className="admin-btn admin-btn--primary" onClick={onConclusions}>
            Generar conclusiones
          </button>
        ) : null}
        {showAddMember ? (
          <button
            type="button"
            className="admin-btn admin-btn--ghost admin-topbar__add-member"
            onClick={onAddMember}
          >
            +member
          </button>
        ) : null}
      </div>
    </header>
  )
}
