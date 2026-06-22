import { useMembersContext } from '../../context/MembersContext'
import { DataError, DataLoading } from '../shared/DataState'
import AtvLogo from '../shared/AtvLogo'
import './login.css'

export default function SelectScreen({ onSelect, onBack }) {
  const { members, loading, error, reload } = useMembersContext()

  return (
    <div className="atv-auth">
      <div className="atv-auth__inner atv-auth__inner--wide">
        <AtvLogo className="atv-auth__logo" />
        <p className="atv-auth__eyebrow">Identificación</p>
        <h1 className="atv-auth__title">¿Quién sos?</h1>
        <div className="atv-auth__line" />
        {loading ? <DataLoading /> : null}
        {error ? <DataError message={error} onRetry={reload} /> : null}
        {!loading && !error ? (
          <div className="atv-auth__grid">
            {members.map((member) => (
              <button
                key={member.id}
                type="button"
                className="atv-auth__member-card"
                onClick={() => onSelect(member)}
              >
                <span className="atv-auth__avatar">
                  {member.photo ? (
                    <img src={member.photo} alt="" />
                  ) : (
                    member.initials
                  )}
                </span>
                <p className="atv-auth__member-name">{member.name}</p>
                <p className="atv-auth__member-role">{member.role}</p>
              </button>
            ))}
          </div>
        ) : null}
        <div className="atv-auth__actions">
          <button
            type="button"
            className="atv-auth__btn atv-auth__btn--secondary"
            onClick={onBack}
          >
            Volver
          </button>
        </div>
      </div>
    </div>
  )
}
