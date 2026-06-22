import { useState } from 'react'
import { login } from '../../api/auth'
import AtvLogo from '../shared/AtvLogo'
import './login.css'

export default function LoginScreen({ onSuccess }) {
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setSubmitting(true)
    setError('')
    try {
      await login(password)
      onSuccess()
    } catch {
      setError('Contraseña incorrecta.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="atv-auth">
      <div className="atv-auth__inner">
        <AtvLogo className="atv-auth__logo" />
        <p className="atv-auth__eyebrow">ATV Backbone</p>
        <h1 className="atv-auth__title">Acceso al sistema</h1>
        <div className="atv-auth__line" />
        <form className="atv-auth__form" onSubmit={handleSubmit}>
          <input
            type="password"
            className="atv-auth__input"
            placeholder="Contraseña"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value)
              if (error) setError('')
            }}
            autoComplete="current-password"
            autoFocus
            disabled={submitting}
          />
          {error ? <p className="atv-auth__error">{error}</p> : null}
          <button
            type="submit"
            className="atv-auth__btn atv-auth__btn--primary"
            disabled={submitting}
          >
            Ingresar
          </button>
        </form>
      </div>
    </div>
  )
}
