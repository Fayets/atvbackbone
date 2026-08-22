import { apiFetch } from './config'

export function fetchFormTemplates() {
  return apiFetch('/api/forms/')
}

export function fetchFormTemplateByMember(memberId) {
  return apiFetch(`/api/forms/member/${memberId}`)
}

export function updateFormTemplate(templateId, payload) {
  return apiFetch(`/api/forms/${templateId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

export function createSubmission(payload) {
  return apiFetch('/api/submissions/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

export function updateSubmissionByWeek(memberId, week, month, year, answers) {
  const params = new URLSearchParams({ week: String(week), month: String(month), year: String(year) })
  return apiFetch(`/api/submissions/member/${memberId}/week?${params}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ answers }),
  })
}

export function deleteSubmissionByWeek(memberId, week, month, year) {
  const params = new URLSearchParams({ week: String(week), month: String(month), year: String(year) })
  return apiFetch(`/api/submissions/member/${memberId}/week?${params}`, {
    method: 'DELETE',
  })
}

export function fetchSubmissionsByMember(memberId) {
  return apiFetch(`/api/submissions/member/${memberId}`)
}

export function fetchSubmissionsByMonth(month, year) {
  return apiFetch(`/api/submissions/month?month=${month}&year=${year}`)
}

export async function tryFetchSubmissionByWeek(memberId, week, month, year) {
  const url = `/api/submissions/member/${memberId}/week?week=${week}&month=${month}&year=${year}`
  const response = await fetch(url, {
    credentials: 'include',
    headers: { Accept: 'application/json' },
  })

  if (response.status === 404) return null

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
