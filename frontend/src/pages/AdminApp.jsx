import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import LoginScreen from '../components/login/LoginScreen'
import AdminPage from './AdminPage'
import ProtectedRoute from '../components/ProtectedRoute'
import { MembersProvider } from '../context/MembersContext'
import { getSession, logout } from '../api/auth'

export default function AdminApp() {
  const [loading, setLoading] = useState(true)
  const [session, setSession] = useState(null)

  useEffect(() => {
    getSession().then((s) => {
      setSession(s?.role === 'admin' ? s : null)
      setLoading(false)
    })
  }, [])

  async function handleLogout() {
    await logout()
    setSession(null)
  }

  function handleAuthSuccess(result) {
    if (result?.role === 'admin') {
      setSession(result)
    }
  }

  if (loading) {
    return (
      <div
        style={{
          background: '#0d0d0d',
          height: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div style={{ display: 'flex', gap: '6px' }}>
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              style={{
                width: '6px',
                height: '6px',
                borderRadius: '50%',
                background: '#ff0033',
                animation: `pulse 1.2s infinite ${i * 0.2}s`,
              }}
            />
          ))}
        </div>
      </div>
    )
  }

  if (!session) {
    return (
      <LoginScreen
        mode="admin"
        onSuccess={handleAuthSuccess}
        footer={
          <Link to="/equipo" className="atv-auth__link">
            Acceso del equipo →
          </Link>
        }
      />
    )
  }

  return (
    <MembersProvider>
      <ProtectedRoute>
        <AdminPage onLogout={handleLogout} />
      </ProtectedRoute>
    </MembersProvider>
  )
}
