import claudeLogo from '../../assets/claude-logo.png'
import './admin.css'

function WeekCheckIcon({ done }) {
  return (
    <span
      className={`member-card__week-check${done ? ' member-card__week-check--done' : ''}`}
      aria-hidden="true"
    >
      <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
        <path
          d="M1 4L3.5 6.5L9 1"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  )
}

function IconEdit() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path
        d="M9.5 2.5l2 2L5 11H3v-2l6.5-6.5z"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export default function MemberCard({ member, onClaude, onDaily, onEdit, onWeekClick }) {
  const docLabel = member.doc ? 'SI' : 'NO'

  return (
    <article className="member-card">
      <div className="member-card__top">
        <div className="member-card__avatar-wrap">
          {member.photo ? (
            <div className="member-card__avatar">
              <img src={member.photo} alt={member.name} />
            </div>
          ) : (
            <div className="member-card__avatar">{member.initials}</div>
          )}
        </div>
        <div className="member-card__info">
          <div className="member-card__name-row">
            <h3 className="member-card__name">{member.name}</h3>
            <button
              type="button"
              className="member-card__edit"
              onClick={onEdit}
              aria-label={`Editar ${member.name}`}
              title="Editar integrante"
            >
              <IconEdit />
            </button>
          </div>
          <p className="member-card__role">{member.role}</p>
          <p
            className={`member-card__doc member-card__doc--${member.doc ? 'yes' : 'no'}`}
          >
            Doc de rol: {docLabel}
          </p>
        </div>
        <button
          type="button"
          className="member-card__claude"
          onClick={onClaude}
          aria-label={`Análisis Claude de ${member.name}`}
          title="Análisis Claude"
        >
          <img src={claudeLogo} alt="" className="member-card__claude-icon" />
        </button>
      </div>

      <div>
        <p className="member-card__weeks-label">Semanas</p>
        <div className="member-card__weeks">
          {(member.weeks ?? []).map((done, index) => {
            const weekNumber = index + 1
            const hasSubmission = Boolean(member.weekSubmissions?.[index])
            const weekDone = Boolean(done || hasSubmission)
            const className = [
              'member-card__week',
              weekDone ? 'member-card__week--done' : '',
              hasSubmission ? 'member-card__week--clickable' : '',
            ]
              .filter(Boolean)
              .join(' ')

            if (hasSubmission) {
              return (
                <button
                  key={index}
                  type="button"
                  className={className}
                  title={`Ver formulario · Semana ${weekNumber}`}
                  aria-label={`Ver formulario semana ${weekNumber} de ${member.name}`}
                  onClick={() => onWeekClick?.(member, weekNumber)}
                >
                  <WeekCheckIcon done={weekDone} />
                  <span className="member-card__week-num font-mono-num">{weekNumber}</span>
                </button>
              )
            }

            return (
              <div
                key={index}
                className={className}
                title={`Semana ${weekNumber} · sin envío`}
                aria-hidden="true"
              >
                <WeekCheckIcon done={false} />
                <span className="member-card__week-num font-mono-num">{weekNumber}</span>
              </div>
            )
          })}
        </div>
      </div>

      <div className="member-card__footer">
        <p className="member-card__dailys">
          <span className="font-mono-num">{member.dailys}</span> cargados este mes
        </p>
        <button type="button" className="member-card__daily-btn" onClick={onDaily}>
          Cargar daily
        </button>
      </div>
    </article>
  )
}
