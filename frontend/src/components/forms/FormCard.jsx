import './forms.css'

function FormDocIcon() {
  return (
    <svg className="form-card__svg" viewBox="0 0 48 48" aria-hidden="true">
      <path
        className="form-card__svg-page"
        d="M12 6h16l10 10v22a3 3 0 0 1-3 3H12a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3z"
      />
      <path className="form-card__svg-fold" d="M28 6v10h10" />
      <path className="form-card__svg-lines" d="M16 26h16M16 32h12" />
      <circle className="form-card__svg-pen" cx="34" cy="16" r="5" />
      <path className="form-card__svg-pen" d="M30 20l-5 5" />
    </svg>
  )
}

export default function FormCard({ member, hasSubmission, onSelect }) {
  const isReady = Boolean(hasSubmission)

  return (
    <button type="button" className="form-card" onClick={() => onSelect(member)}>
      <div className="form-card__icon">
        <span
          className={`form-card__badge form-card__badge--${isReady ? 'ready' : 'pending'}`}
        >
          {isReady ? 'Listo' : 'Pendiente'}
        </span>
        <FormDocIcon />
      </div>
      <p className="form-card__name">{member.name}</p>
      <p className="form-card__role">{member.role}</p>
    </button>
  )
}
