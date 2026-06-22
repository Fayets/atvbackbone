import '../login/login.css'

export function DataLoading({ message = 'Cargando integrantes…' }) {
  return <p className="atv-auth__member-role">{message}</p>
}

export function DataError({ message, onRetry }) {
  return (
    <div className="atv-auth__actions">
      <p className="atv-auth__member-role" style={{ color: 'var(--atv-red, #ff0033)' }}>
        {message}
      </p>
      {onRetry ? (
        <button type="button" className="atv-auth__btn atv-auth__btn--secondary" onClick={onRetry}>
          Reintentar
        </button>
      ) : null}
    </div>
  )
}
