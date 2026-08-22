import { useState } from 'react'
import { login, loginMember } from '../../api/auth'
import AtvLogo from '../shared/AtvLogo'
import './login.css'

export default function LoginScreen({ mode = 'admin', onSuccess, footer = null }) {
  const isMember = mode === 'member'
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setSubmitting(true)
    setError('')
    try {
      const result = isMember
        ? await loginMember(password)
        : await login(username, password)
      onSuccess(result)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isMember
            ? 'Contraseña incorrecta.'
            : 'Usuario o contraseña incorrectos.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="atv-auth">
      <div className="atv-auth__inner">
        <AtvLogo className="atv-auth__logo" />
        <p className="atv-auth__eyebrow">ATV Backbone</p>
        <h1 className="atv-auth__title">
          {isMember ? 'Acceso del equipo' : 'Acceso admin'}
        </h1>
        <div className="atv-auth__line" />
        <form className="atv-auth__form" onSubmit={handleSubmit}>
          {!isMember ? (
            <input
              type="text"
              className="atv-auth__input"
              placeholder="Usuario"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value)
                if (error) setError('')
              }}
              autoComplete="username"
              autoFocus
              disabled={submitting}
            />
          ) : null}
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
            autoFocus={isMember}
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
          {footer ? <div className="atv-auth__footer">{footer}</div> : null}
        </form>
      </div>
    </div>
  )
}
