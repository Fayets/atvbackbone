import AtvLogo from '../shared/AtvLogo'
import './login.css'

export default function ConfirmScreen({ member, onConfirm, onBack }) {
  if (!member) return null

  return (
    <div className="atv-auth">
      <div className="atv-auth__inner">
        <AtvLogo className="atv-auth__logo" />
        <p className="atv-auth__eyebrow">Confirmación</p>
        <h1 className="atv-auth__title">¿Sos vos?</h1>
        <div className="atv-auth__line" />
        <span className="atv-auth__avatar atv-auth__avatar--lg">
          {member.photo ? (
            <img src={member.photo} alt="" />
          ) : (
            member.initials
          )}
        </span>
        <p className="atv-auth__confirm-name">{member.name}</p>
        <p className="atv-auth__confirm-role">{member.role}</p>
        <div className="atv-auth__actions">
          <button
            type="button"
            className="atv-auth__btn atv-auth__btn--primary"
            onClick={onConfirm}
          >
            Sí, soy yo · Ingresar
          </button>
          <button
            type="button"
            className="atv-auth__btn atv-auth__btn--secondary"
            onClick={onBack}
          >
            No soy yo · Volver
          </button>
        </div>
      </div>
    </div>
  )
}
