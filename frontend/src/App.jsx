import { useEffect, useState } from 'react'
import LoginScreen from './components/login/LoginScreen'
import AdminPage from './pages/AdminPage'
import ProtectedRoute from './components/ProtectedRoute'
import { MembersProvider } from './context/MembersContext'
import { getSession, logout } from './api/auth'

export default function App() {
  const [loading, setLoading] = useState(true)
  const [authed, setAuthed] = useState(false)

  useEffect(() => {
    getSession().then((session) => {
      setAuthed(!!session)
      setLoading(false)
    })
  }, [])

  async function handleLogout() {
    await logout()
    setAuthed(false)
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

  if (!authed) {
    return <LoginScreen onSuccess={() => setAuthed(true)} />
  }

  return (
    <MembersProvider>
      <ProtectedRoute>
        <AdminPage onLogout={handleLogout} />
      </ProtectedRoute>
    </MembersProvider>
  )
}
