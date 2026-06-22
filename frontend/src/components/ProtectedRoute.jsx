import { useEffect, useState } from 'react'
import { getSession } from '../api/auth'

export default function ProtectedRoute({ children }) {
  const [loading, setLoading] = useState(true)
  const [authed, setAuthed] = useState(false)

  useEffect(() => {
    getSession().then((session) => {
      setAuthed(!!session)
      setLoading(false)
    })
  }, [])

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

  if (!authed) return null

  return children
}
