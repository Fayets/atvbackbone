import { apiFetch } from './config'

export function fetchMembers() {
  return apiFetch('/api/members/')
}

export function fetchMember(id) {
  return apiFetch(`/api/members/${id}`)
}

export function createMember(payload) {
  return apiFetch('/api/members/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

export function updateMember(id, payload) {
  return apiFetch(`/api/members/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

export function deleteMember(id) {
  return apiFetch(`/api/members/${id}`, { method: 'DELETE' })
}
