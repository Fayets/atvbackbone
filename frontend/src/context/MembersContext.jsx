import { createContext, useContext } from 'react'
import { useMembers } from '../hooks/useMembers'

const MembersContext = createContext(null)

export function MembersProvider({ children }) {
  const value = useMembers()
  return <MembersContext.Provider value={value}>{children}</MembersContext.Provider>
}

export function useMembersContext() {
  const ctx = useContext(MembersContext)
  if (!ctx) {
    throw new Error('useMembersContext debe usarse dentro de MembersProvider')
  }
  return ctx
}
