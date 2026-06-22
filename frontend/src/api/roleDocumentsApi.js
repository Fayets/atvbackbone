import { apiFetch } from './config'

export function fetchRoleDocuments() {
  return apiFetch('/api/role-documents/')
}

export function fetchRoleDocumentByMember(memberId) {
  return apiFetch(`/api/role-documents/member/${memberId}`)
}

export function roleDocumentFileUrl(fileUrl) {
  if (!fileUrl) return ''
  if (fileUrl.startsWith('http://') || fileUrl.startsWith('https://')) return fileUrl
  return fileUrl
}

export async function uploadRoleDocument(memberId, file) {
  const form = new FormData()
  form.append('file', file)

  const response = await fetch(`/api/role-documents/member/${memberId}`, {
    method: 'POST',
    credentials: 'include',
    body: form,
  })

  if (!response.ok) {
    let detail = response.statusText
    try {
      const body = await response.json()
      if (body?.detail) {
        detail = typeof body.detail === 'string' ? body.detail : JSON.stringify(body.detail)
      }
    } catch {
      /* ignore */
    }
    throw new Error(detail || `HTTP ${response.status}`)
  }

  return response.json()
}

export async function replaceRoleDocument(memberId, file) {
  const form = new FormData()
  form.append('file', file)

  const response = await fetch(`/api/role-documents/member/${memberId}`, {
    method: 'PUT',
    credentials: 'include',
    body: form,
  })

  if (!response.ok) {
    let detail = response.statusText
    try {
      const body = await response.json()
      if (body?.detail) {
        detail = typeof body.detail === 'string' ? body.detail : JSON.stringify(body.detail)
      }
    } catch {
      /* ignore */
    }
    throw new Error(detail || `HTTP ${response.status}`)
  }

  return response.json()
}

export function deleteRoleDocument(memberId) {
  return apiFetch(`/api/role-documents/member/${memberId}`, { method: 'DELETE' })
}
