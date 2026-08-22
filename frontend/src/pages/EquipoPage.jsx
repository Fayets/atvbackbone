import { useEffect, useState } from 'react'
import LoginScreen from '../components/login/LoginScreen'
import SelectScreen from '../components/login/SelectScreen'
import MemberPage from './MemberPage'
import { MembersProvider } from '../context/MembersContext'
import { getSession, logout } from '../api/auth'

/**
 * Vista exclusiva del equipo en /equipo:
 * password compartida → ¿quién sos? → formulario.
 */
export default function EquipoPage() {
  const [loading, setLoading] = useState(true)
  const [authed, setAuthed] = useState(false)
  const [selectedMember, setSelectedMember] = useState(null)

  useEffect(() => {
    getSession().then((s) => {
      setAuthed(s?.role === 'member')
      setLoading(false)
    })
  }, [])

  async function handleLogout() {
    await logout()
    setAuthed(false)
    setSelectedMember(null)
  }

  function handleAuthSuccess() {
    setAuthed(true)
    setSelectedMember(null)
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
    return <LoginScreen mode="member" onSuccess={handleAuthSuccess} />
  }

  return (
    <MembersProvider>
      {selectedMember ? (
        <MemberPage member={selectedMember} onLogout={handleLogout} />
      ) : (
        <SelectScreen
          onSelect={(member) => setSelectedMember(member)}
          onBack={handleLogout}
        />
      )}
    </MembersProvider>
  )
}
